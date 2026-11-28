import {
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { In, IsNull, Repository } from 'typeorm';
import { v4 as uuidv4 } from 'uuid';

import { SocialProfile, PrivacyLevel } from '../entities/social-profile.entity';
import { Follow, FollowStatus } from '../entities/follow.entity';
import { Post } from '../entities/post.entity';
import { Story } from '../entities/story.entity';
import { StoryView } from '../entities/story-view.entity';
import { StoryHighlight } from '../entities/story-highlight.entity';
import { StoryHighlightItem } from '../entities/story-highlight-item.entity';
import { Like } from '../entities/like.entity';
import { Comment } from '../entities/comment.entity';
import { SocialBlock } from '../entities/social-block.entity';
import { SocialReport, SocialReportTargetType } from '../entities/social-report.entity';
import { User } from '../entities/user.entity';
import { StorageService } from './storage.service';
import { AiService } from './ai.service';
import { NotificationService } from './notification.service';
import {
  CreateCommentDto,
  CreateHighlightDto,
  CreatePostDto,
  CreateSocialReportDto,
  CreateStoryDto,
  LikeTargetType,
  UpdateSocialProfileDto,
  UploadMediaDto,
} from '../dtos/social.dto';

@Injectable()
export class SocialService {
  constructor(
    @InjectRepository(SocialProfile)
    private readonly profileRepo: Repository<SocialProfile>,
    @InjectRepository(Follow)
    private readonly followRepo: Repository<Follow>,
    @InjectRepository(Post)
    private readonly postRepo: Repository<Post>,
    @InjectRepository(Story)
    private readonly storyRepo: Repository<Story>,
    @InjectRepository(StoryView)
    private readonly storyViewRepo: Repository<StoryView>,
    @InjectRepository(StoryHighlight)
    private readonly highlightRepo: Repository<StoryHighlight>,
    @InjectRepository(StoryHighlightItem)
    private readonly highlightItemRepo: Repository<StoryHighlightItem>,
    @InjectRepository(Like)
    private readonly likeRepo: Repository<Like>,
    @InjectRepository(Comment)
    private readonly commentRepo: Repository<Comment>,
    @InjectRepository(SocialReport)
    private readonly reportRepo: Repository<SocialReport>,
    @InjectRepository(SocialBlock)
    private readonly blockRepo: Repository<SocialBlock>,
    @InjectRepository(User)
    private readonly userRepo: Repository<User>,
    private readonly storageService: StorageService,
    private readonly aiService: AiService,
    private readonly notificationService: NotificationService,
  ) {}

  private async ensureProfile(userId: number): Promise<SocialProfile> {
    let profile = await this.profileRepo.findOne({
      where: { user: { id: userId } },
    });

    if (!profile) {
      profile = this.profileRepo.create({ user: { id: userId } });
      profile = await this.profileRepo.save(profile);
    }

    return profile;
  }

  private async sendSocialNotification(targetUserId: number, actorUserId: number, titleKey: string, bodyKey: string) {
    if (targetUserId === actorUserId) return;

    const [settings, actor, target] = await Promise.all([
      this.notificationService.getSettingsByUserId(targetUserId),
      this.userRepo.findOne({ where: { id: actorUserId } }),
      this.userRepo.findOne({ where: { id: targetUserId } }),
    ]);

    if (!settings.allEnabled || !settings.fcmToken || !actor || !target) return;

    await this.notificationService.sendLocalizedNotification(
      targetUserId,
      settings.fcmToken,
      target.language || 'az',
      titleKey,
      bodyKey,
      actor.fullName,
    );
  }

  private async attachLikedState(posts: Post[], userId: number) {
    if (!posts.length) return posts;

    const postIds = posts.map(post => post.id);
    const likes = await this.likeRepo.find({
      where: { user: { id: userId }, post: { id: In(postIds), deletedAt: IsNull() } },
      relations: ['post'],
    });
    const likedIds = new Set(likes.map(like => like.post.id));

    return posts.map(post => ({
      ...post,
      isLiked: likedIds.has(post.id),
    }));
  }

  private async getFollowRelation(
    requesterId: number,
    targetId: number,
  ): Promise<Follow | null> {
    return this.followRepo.findOne({
      where: { follower: { id: requesterId }, following: { id: targetId } },
    });
  }

  private async getBlockedUserIds(userId: number): Promise<number[]> {
    const blocks = await this.blockRepo.find({
      where: [
        { blocker: { id: userId } },
        { blocked: { id: userId } },
      ],
      relations: ['blocker', 'blocked'],
    });

    return blocks.map((block) => (
      block.blocker.id === userId ? block.blocked.id : block.blocker.id
    ));
  }

  private async isBlockedBetween(firstUserId: number, secondUserId: number): Promise<boolean> {
    const block = await this.blockRepo.findOne({
      where: [
        { blocker: { id: firstUserId }, blocked: { id: secondUserId } },
        { blocker: { id: secondUserId }, blocked: { id: firstUserId } },
      ],
    });

    return Boolean(block);
  }

  async getSocialProfile(targetUserId: number, requesterId: number) {
    const user = await this.userRepo.findOne({ where: { id: targetUserId } });
    if (!user) throw new NotFoundException();

    const profile = await this.ensureProfile(targetUserId);
    const followRelation = await this.getFollowRelation(requesterId, targetUserId);

    const isOwner = requesterId === targetUserId;
    const isFollowing = followRelation?.status === FollowStatus.ACCEPTED;
    const isPending = followRelation?.status === FollowStatus.PENDING;
    const isPrivate = profile.privacy === PrivacyLevel.PRIVATE;
    const isBlocked = await this.isBlockedBetween(requesterId, targetUserId);

    const canSeePosts = !isBlocked && (isOwner || !isPrivate || isFollowing);

    return {
      userId: user.id,
      fullName: user.fullName,
      avatarUrl: profile.avatarUrl || user.avatarUrl,
      bio: profile.bio,
      privacy: profile.privacy,
      followersCount: profile.followersCount,
      followingCount: profile.followingCount,
      isFollowing,
      isPending,
      isBlocked,
      isOwner,
      canSeePosts,
    };
  }

  async updateSocialProfile(userId: number, dto: UpdateSocialProfileDto) {
    const profile = await this.ensureProfile(userId);

    if (dto.bio !== undefined) profile.bio = dto.bio;
    if (dto.privacy !== undefined) profile.privacy = dto.privacy;
    if (dto.avatarUrl !== undefined) profile.avatarUrl = dto.avatarUrl;

    await this.profileRepo.save(profile);
    return this.getSocialProfile(userId, userId);
  }

  async getPresignedUploadUrl(userId: number, dto: UploadMediaDto) {
    try {
      const ext = dto.contentType.split('/')[1] || 'bin';
    const key = `social/${userId}/${uuidv4()}.${ext}`;
    const uploadUrl = await this.storageService.generatePresignedUploadUrl(
      key,
      dto.contentType,
    );
    const publicUrl = this.storageService.buildPublicUrl(key);
    console.log({ uploadUrl, publicUrl, key });

    return { uploadUrl, publicUrl, key };
    } catch (e) {
      console.log({e});
      return { uploadUrl: '', publicUrl: '', key: '' };
    }
  }

  async getHiddenPosts(page: number, limit: number) {
    const offset = (page - 1) * limit;

    const [posts, total] = await this.postRepo.findAndCount({
      where: { isHidden: true },
      relations: ['user'],
      order: { createdAt: 'DESC' },
      take: limit,
      skip: offset,
    });

    return { data: posts, total, page, limit };
  }

  async restoreHiddenPost(postId: number) {
    const post = await this.postRepo.findOne({
      where: { id: postId, isHidden: true },
    });

    if (!post) throw new NotFoundException();

    post.isHidden = false;
    post.moderationNote = null;
    await this.postRepo.save(post);

    return { success: true };
  }

  async deletePostAsAdmin(postId: number) {
    const post = await this.postRepo.findOne({
      where: { id: postId },
    });

    if (!post) throw new NotFoundException();

    await this.postRepo.update({ id: post.id }, { isHidden: true, deletedAt: new Date() });

    return { success: true };
  }

  async reportTarget(userId: number, dto: CreateSocialReportDto) {
    const report = this.reportRepo.create({
      reporter: { id: userId },
      targetType: dto.targetType,
      reason: dto.reason,
    });

    if (dto.targetType === SocialReportTargetType.POST) {
      const post = await this.postRepo.findOne({
        where: { id: dto.targetId, deletedAt: IsNull() },
        relations: ['user'],
      });
      if (!post) throw new NotFoundException();
      if (post.user.id === userId) throw new ForbiddenException();
      report.post = post;
      report.reportedUser = post.user;
    }

    if (dto.targetType === SocialReportTargetType.COMMENT) {
      const comment = await this.commentRepo.findOne({
        where: { id: dto.targetId, deletedAt: IsNull() },
        relations: ['user'],
      });
      if (!comment) throw new NotFoundException();
      if (comment.user.id === userId) throw new ForbiddenException();
      report.comment = comment;
      report.reportedUser = comment.user;
    }

    if (dto.targetType === SocialReportTargetType.USER) {
      const user = await this.userRepo.findOne({ where: { id: dto.targetId } });
      if (!user) throw new NotFoundException();
      if (user.id === userId) throw new ForbiddenException();
      report.reportedUser = user;
    }

    await this.reportRepo.save(report);

    return { success: true };
  }

  async blockUser(blockerId: number, blockedId: number) {
    if (blockerId === blockedId) throw new ForbiddenException();

    const user = await this.userRepo.findOne({ where: { id: blockedId } });
    if (!user) throw new NotFoundException();

    const existing = await this.blockRepo.findOne({
      where: { blocker: { id: blockerId }, blocked: { id: blockedId } },
    });

    if (!existing) {
      const block = this.blockRepo.create({
        blocker: { id: blockerId },
        blocked: { id: blockedId },
      });
      await this.blockRepo.save(block);
    }

    const follows = await this.followRepo.find({
      where: [
        { follower: { id: blockerId }, following: { id: blockedId } },
        { follower: { id: blockedId }, following: { id: blockerId } },
      ],
      relations: ['follower', 'following'],
    });

    for (const follow of follows) {
      if (follow.status === FollowStatus.ACCEPTED) {
        await this.profileRepo.decrement({ user: { id: follow.following.id } }, 'followersCount', 1);
        await this.profileRepo.decrement({ user: { id: follow.follower.id } }, 'followingCount', 1);
      }
      await this.followRepo.remove(follow);
    }

    return { success: true };
  }

  async unblockUser(blockerId: number, blockedId: number) {
    const block = await this.blockRepo.findOne({
      where: { blocker: { id: blockerId }, blocked: { id: blockedId } },
    });

    if (!block) throw new NotFoundException();

    await this.blockRepo.remove(block);

    return { success: true };
  }

  async sendFollowRequest(followerId: number, followingId: number) {
    if (followerId === followingId) throw new ForbiddenException();
    if (await this.isBlockedBetween(followerId, followingId)) throw new ForbiddenException();

    const existing = await this.getFollowRelation(followerId, followingId);
    if (existing) return existing;

    const targetProfile = await this.ensureProfile(followingId);
    const status =
      targetProfile.privacy === PrivacyLevel.PRIVATE
        ? FollowStatus.PENDING
        : FollowStatus.ACCEPTED;

    const follow = this.followRepo.create({
      follower: { id: followerId },
      following: { id: followingId },
      status,
    });

    const saved = await this.followRepo.save(follow);

    if (status === FollowStatus.ACCEPTED) {
      await this.profileRepo.increment(
        { user: { id: followingId } },
        'followersCount',
        1,
      );
      await this.profileRepo.increment(
        { user: { id: followerId } },
        'followingCount',
        1,
      );
    }

    await this.sendSocialNotification(
      followingId,
      followerId,
      status === FollowStatus.PENDING ? 'NOTIFY.SOCIAL_FOLLOW_REQUEST_TITLE' : 'NOTIFY.SOCIAL_FOLLOW_TITLE',
      status === FollowStatus.PENDING ? 'NOTIFY.SOCIAL_FOLLOW_REQUEST_BODY' : 'NOTIFY.SOCIAL_FOLLOW_BODY',
    ).catch(() => undefined);

    return saved;
  }

  async acceptFollowRequest(userId: number, followerId: number) {
    const follow = await this.followRepo.findOne({
      where: {
        follower: { id: followerId },
        following: { id: userId },
        status: FollowStatus.PENDING,
      },
    });

    if (!follow) throw new NotFoundException();

    follow.status = FollowStatus.ACCEPTED;
    await this.followRepo.save(follow);

    await this.profileRepo.increment(
      { user: { id: userId } },
      'followersCount',
      1,
    );
    await this.profileRepo.increment(
      { user: { id: followerId } },
      'followingCount',
      1,
    );

    await this.sendSocialNotification(
      followerId,
      userId,
      'NOTIFY.SOCIAL_FOLLOW_ACCEPTED_TITLE',
      'NOTIFY.SOCIAL_FOLLOW_ACCEPTED_BODY',
    ).catch(() => undefined);

    return { success: true };
  }

  async rejectFollowRequest(userId: number, followerId: number) {
    const follow = await this.followRepo.findOne({
      where: {
        follower: { id: followerId },
        following: { id: userId },
        status: FollowStatus.PENDING,
      },
    });

    if (!follow) throw new NotFoundException();

    await this.followRepo.remove(follow);

    return { success: true };
  }

  async unfollowUser(followerId: number, followingId: number) {
    const follow = await this.getFollowRelation(followerId, followingId);
    if (!follow) throw new NotFoundException();

    await this.followRepo.remove(follow);

    if (follow.status === FollowStatus.ACCEPTED) {
      await this.profileRepo.decrement(
        { user: { id: followingId } },
        'followersCount',
        1,
      );
      await this.profileRepo.decrement(
        { user: { id: followerId } },
        'followingCount',
        1,
      );
    }

    return { success: true };
  }

  async getPendingRequests(userId: number) {
    return this.followRepo.find({
      where: { following: { id: userId }, status: FollowStatus.PENDING },
      relations: ['follower'],
      order: { createdAt: 'DESC' },
    });
  }

  async getFollowers(targetUserId: number, requesterId: number) {
    await this.assertCanViewProfile(targetUserId, requesterId);

    const follows = await this.followRepo.find({
      where: { following: { id: targetUserId }, status: FollowStatus.ACCEPTED },
      relations: ['follower'],
      order: { createdAt: 'DESC' },
    });

    return follows.map((f) => ({
      userId: f.follower.id,
      fullName: f.follower.fullName,
      avatarUrl: f.follower.avatarUrl,
      followedAt: f.createdAt,
    }));
  }

  async getFollowing(targetUserId: number, requesterId: number) {
    await this.assertCanViewProfile(targetUserId, requesterId);

    const follows = await this.followRepo.find({
      where: { follower: { id: targetUserId }, status: FollowStatus.ACCEPTED },
      relations: ['following'],
      order: { createdAt: 'DESC' },
    });

    return follows.map((f) => ({
      userId: f.following.id,
      fullName: f.following.fullName,
      avatarUrl: f.following.avatarUrl,
      followedAt: f.createdAt,
    }));
  }

  async createPost(userId: number, dto: CreatePostDto) {
    const post = this.postRepo.create({ ...dto, user: { id: userId } });
    const saved = await this.postRepo.save(post);

    if (dto.content) {
      this.aiService.moderateContent(dto.content).then(async (result) => {
        if (!result.isSafe) {
          await this.postRepo.update(saved.id, {
            isHidden: true,
            moderationNote: result.reason,
          });
        }
      }).catch(() => undefined);
    }

    return saved;
  }

  async deletePost(userId: number, postId: number) {
    const post = await this.postRepo.findOne({
      where: { id: postId, user: { id: userId }, deletedAt: IsNull() },
    });

    if (!post) throw new NotFoundException();

    await this.postRepo.update({ id: post.id }, { isHidden: true, deletedAt: new Date() });

    return { success: true };
  }

  async getFeed(userId: number, page: number, limit: number) {
    const offset = (page - 1) * limit;

    const followingIds = await this.followRepo
      .find({
        where: { follower: { id: userId }, status: FollowStatus.ACCEPTED },
        select: ['following'],
        relations: ['following'],
      })
      .then((follows) => follows.map((f) => f.following.id));

    const ids = [userId, ...followingIds];
    const blockedIds = await this.getBlockedUserIds(userId);
    const visibleIds = ids.filter((id) => !blockedIds.includes(id));

    if (!visibleIds.length) {
      return { data: [], total: 0, page, limit };
    }

    const [posts, total] = await this.postRepo.findAndCount({
      where: { user: { id: In(visibleIds) }, isHidden: false, deletedAt: IsNull() },
      relations: ['user'],
      order: { createdAt: 'DESC' },
      take: limit,
      skip: offset,
    });

    return { data: await this.attachLikedState(posts, userId), total, page, limit };
  }

  async getExplorePosts(userId: number, page: number, limit: number) {
    const offset = (page - 1) * limit;
    const blockedIds = await this.getBlockedUserIds(userId);

    const publicProfileUserIds = await this.profileRepo
      .find({ where: { privacy: PrivacyLevel.PUBLIC }, relations: ['user'] })
      .then((profiles) => profiles.map((p) => p.user.id).filter((id) => id !== userId && !blockedIds.includes(id)));

    if (!publicProfileUserIds.length) {
      return { data: [], total: 0, page, limit };
    }

    const query = this.postRepo
      .createQueryBuilder('post')
      .leftJoinAndSelect('post.user', 'user')
      .where('post.isHidden = false')
      .andWhere('post.deletedAt IS NULL')
      .andWhere('user.id IN (:...userIds)', { userIds: publicProfileUserIds })
      .orderBy('(post.likesCount * 3 + post.commentsCount * 2)', 'DESC')
      .addOrderBy('post.createdAt', 'DESC')
      .take(limit)
      .skip(offset);

    const [posts, total] = await query.getManyAndCount();

    return { data: await this.attachLikedState(posts, userId), total, page, limit };
  }

  async getUserPosts(
    targetUserId: number,
    requesterId: number,
    page: number,
    limit: number,
  ) {
    await this.assertCanViewProfile(targetUserId, requesterId);

    const offset = (page - 1) * limit;

    const [posts, total] = await this.postRepo.findAndCount({
      where: { user: { id: targetUserId }, isHidden: false, deletedAt: IsNull() },
      relations: ['user'],
      order: { createdAt: 'DESC' },
      take: limit,
      skip: offset,
    });

    return { data: await this.attachLikedState(posts, requesterId), total, page, limit };
  }

  async createStory(userId: number, dto: CreateStoryDto) {
    const expiresAt = new Date();
    expiresAt.setHours(expiresAt.getHours() + 24);

    const story = this.storyRepo.create({
      ...dto,
      expiresAt,
      user: { id: userId },
    });

    return this.storyRepo.save(story);
  }

  async getActiveStories(userId: number) {
    const followingIds = await this.followRepo
      .find({
        where: { follower: { id: userId }, status: FollowStatus.ACCEPTED },
        relations: ['following'],
      })
      .then((follows) => follows.map((f) => f.following.id));

    const ids = [userId, ...followingIds];
    const blockedIds = await this.getBlockedUserIds(userId);
    const visibleIds = ids.filter((id) => !blockedIds.includes(id));
    const now = new Date();

    if (!visibleIds.length) return [];

    const stories = await this.storyRepo
      .createQueryBuilder('story')
      .leftJoinAndSelect('story.user', 'user')
      .where('story.user IN (:...ids)', { ids: visibleIds })
      .andWhere('story.isArchived = false')
      .andWhere('story.deletedAt IS NULL')
      .andWhere('story.expiresAt > :now', { now })
      .orderBy('user.id', 'ASC')
      .addOrderBy('story.createdAt', 'ASC')
      .getMany();

    const grouped = new Map<number, { user: Partial<User>; stories: Story[] }>();

    for (const story of stories) {
      if (!grouped.has(story.user.id)) {
        grouped.set(story.user.id, {
          user: {
            id: story.user.id,
            fullName: story.user.fullName,
            avatarUrl: story.user.avatarUrl,
          },
          stories: [],
        });
      }
      grouped.get(story.user.id).stories.push(story);
    }

    return Array.from(grouped.values());
  }

  async getArchivedStories(userId: number) {
    return this.storyRepo.find({
      where: { user: { id: userId }, deletedAt: IsNull() },
      order: { createdAt: 'DESC' },
    });
  }

  async viewStory(viewerId: number, storyId: number) {
    const story = await this.storyRepo.findOne({ where: { id: storyId, deletedAt: IsNull() } });
    if (!story) throw new NotFoundException();

    const existing = await this.storyViewRepo.findOne({
      where: { user: { id: viewerId }, story: { id: storyId } },
    });

    if (existing) return { alreadyViewed: true };

    const view = this.storyViewRepo.create({
      user: { id: viewerId },
      story: { id: storyId },
    });

    await this.storyViewRepo.save(view);

    return { recorded: true };
  }

  async getStoryViewers(ownerId: number, storyId: number) {
    const story = await this.storyRepo.findOne({
      where: { id: storyId, deletedAt: IsNull() },
      relations: ['user'],
    });

    if (!story) throw new NotFoundException();
    if (story.user.id !== ownerId) throw new ForbiddenException();

    return this.storyViewRepo.find({
      where: { story: { id: storyId } },
      relations: ['user'],
      order: { viewedAt: 'DESC' },
    });
  }

  async deleteStory(userId: number, storyId: number) {
    const story = await this.storyRepo.findOne({
      where: { id: storyId, user: { id: userId }, deletedAt: IsNull() },
    });

    if (!story) throw new NotFoundException();

    await this.storyRepo.update({ id: story.id }, { isArchived: true, deletedAt: new Date() });

    return { success: true };
  }

  async toggleLike(
    userId: number,
    targetId: number,
    targetType: LikeTargetType,
  ) {
    const isPost = targetType === LikeTargetType.POST;

    if (isPost) {
      const post = await this.postRepo.findOne({
        where: { id: targetId, isHidden: false, deletedAt: IsNull() },
        relations: ['user'],
      });
      if (!post) throw new NotFoundException();
      await this.assertCanViewProfile(post.user.id, userId);
    }

    const whereCondition = isPost
      ? { user: { id: userId }, post: { id: targetId } }
      : { user: { id: userId }, story: { id: targetId } };

    const existing = await this.likeRepo.findOne({ where: whereCondition });

    if (existing) {
      await this.likeRepo.remove(existing);

      if (isPost) {
        await this.postRepo.decrement({ id: targetId }, 'likesCount', 1);
      }

      return { liked: false };
    }

    const like = this.likeRepo.create({
      user: { id: userId },
      ...(isPost
        ? { post: { id: targetId } }
        : { story: { id: targetId } }),
    });

    await this.likeRepo.save(like);

    if (isPost) {
      await this.postRepo.increment({ id: targetId }, 'likesCount', 1);
      const post = await this.postRepo.findOne({ where: { id: targetId, deletedAt: IsNull() }, relations: ['user'] });
      if (post) {
        await this.sendSocialNotification(
          post.user.id,
          userId,
          'NOTIFY.SOCIAL_LIKE_TITLE',
          'NOTIFY.SOCIAL_LIKE_BODY',
        ).catch(() => undefined);
      }
    } else {
      const story = await this.storyRepo.findOne({ where: { id: targetId, deletedAt: IsNull() }, relations: ['user'] });
      if (story) {
        await this.sendSocialNotification(
          story.user.id,
          userId,
          'NOTIFY.SOCIAL_LIKE_TITLE',
          'NOTIFY.SOCIAL_LIKE_BODY',
        ).catch(() => undefined);
      }
    }

    return { liked: true };
  }

  async addComment(userId: number, postId: number, dto: CreateCommentDto) {
    const post = await this.postRepo.findOne({
      where: { id: postId, isHidden: false, deletedAt: IsNull() },
      relations: ['user'],
    });
    if (!post) throw new NotFoundException();
    await this.assertCanViewProfile(post.user.id, userId);

    const comment = this.commentRepo.create({
      text: dto.text,
      user: { id: userId },
      post: { id: postId },
      ...(dto.parentId ? { parent: { id: dto.parentId } } : {}),
    });

    const saved = await this.commentRepo.save(comment);

    await this.postRepo.increment({ id: postId }, 'commentsCount', 1);
    if (dto.parentId) {
      await this.commentRepo.increment({ id: dto.parentId }, 'repliesCount', 1);
    }

    if (dto.parentId) {
      const parent = await this.commentRepo.findOne({ where: { id: dto.parentId, deletedAt: IsNull() }, relations: ['user'] });
      if (parent) {
        await this.sendSocialNotification(
          parent.user.id,
          userId,
          'NOTIFY.SOCIAL_COMMENT_TITLE',
          'NOTIFY.SOCIAL_REPLY_BODY',
        ).catch(() => undefined);
      }
    } else {
      await this.sendSocialNotification(
        post.user.id,
        userId,
        'NOTIFY.SOCIAL_COMMENT_TITLE',
        'NOTIFY.SOCIAL_COMMENT_BODY',
      ).catch(() => undefined);
    }

    const hydrated = await this.commentRepo.findOne({
      where: { id: saved.id },
      relations: ['user', 'replies', 'replies.user'],
    });

    return hydrated || saved;
  }

  async getComments(postId: number, requesterId: number, page: number, limit: number) {
    const offset = (page - 1) * limit;

    const post = await this.postRepo.findOne({
      where: { id: postId, isHidden: false, deletedAt: IsNull() },
      relations: ['user'],
    });
    if (!post) throw new NotFoundException();
    await this.assertCanViewProfile(post.user.id, requesterId);

    const [comments, total] = await this.commentRepo.findAndCount({
      where: { post: { id: postId }, parent: IsNull(), deletedAt: IsNull() },
      relations: ['user', 'replies', 'replies.user'],
      order: { createdAt: 'ASC' },
      take: limit,
      skip: offset,
    });

    const visibleComments = comments.map(comment => ({
      ...comment,
      replies: (comment.replies || []).filter(reply => !reply.deletedAt),
    }));

    return { data: visibleComments, total, page, limit };
  }

  async deleteComment(userId: number, commentId: number) {
    const comment = await this.commentRepo.findOne({
      where: { id: commentId, user: { id: userId }, deletedAt: IsNull() },
      relations: ['post', 'parent', 'replies'],
    });

    if (!comment) throw new NotFoundException();

    const deletedAt = new Date();
    const activeReplies = (comment.replies || []).filter(reply => !reply.deletedAt);
    const deletedCount = 1 + activeReplies.length;

    await this.commentRepo.update({ id: comment.id }, { deletedAt });
    if (activeReplies.length) {
      await this.commentRepo.update({ id: In(activeReplies.map(reply => reply.id)) }, { deletedAt });
    }

    await this.postRepo.decrement(
      { id: comment.post.id },
      'commentsCount',
      deletedCount,
    );
    if (comment.parent) {
      await this.commentRepo.decrement({ id: comment.parent.id }, 'repliesCount', 1);
    }

    return { success: true };
  }

  async createHighlight(userId: number, dto: CreateHighlightDto) {
    const highlight = this.highlightRepo.create({
      ...dto,
      user: { id: userId },
    });

    return this.highlightRepo.save(highlight);
  }

  async addStoryToHighlight(
    userId: number,
    highlightId: number,
    storyId: number,
  ) {
    const highlight = await this.highlightRepo.findOne({
      where: { id: highlightId, user: { id: userId } },
    });

    if (!highlight) throw new NotFoundException();

    const story = await this.storyRepo.findOne({
      where: { id: storyId, user: { id: userId }, deletedAt: IsNull() },
    });
    if (!story) throw new NotFoundException();

    const existing = await this.highlightItemRepo.findOne({
      where: { highlight: { id: highlightId }, story: { id: storyId } },
    });

    if (existing) return existing;

    const lastItem = await this.highlightItemRepo.findOne({
      where: { highlight: { id: highlightId } },
      order: { orderIndex: 'DESC' },
    });

    const item = this.highlightItemRepo.create({
      highlight: { id: highlightId },
      story: { id: storyId },
      orderIndex: (lastItem?.orderIndex ?? -1) + 1,
    });

    return this.highlightItemRepo.save(item);
  }

  async getHighlights(targetUserId: number, requesterId: number) {
    await this.assertCanViewProfile(targetUserId, requesterId);

    const highlights = await this.highlightRepo.find({
      where: { user: { id: targetUserId } },
      relations: ['items', 'items.story'],
      order: { createdAt: 'DESC' },
    });

    return highlights.map(highlight => ({
      ...highlight,
      items: highlight.items.filter(item => item.story && !item.story.deletedAt),
    }));
  }

  async deleteHighlight(userId: number, highlightId: number) {
    const highlight = await this.highlightRepo.findOne({
      where: { id: highlightId, user: { id: userId } },
    });

    if (!highlight) throw new NotFoundException();

    await this.highlightRepo.remove(highlight);

    return { success: true };
  }

  async getHighlightStories(highlightId: number, requesterId: number) {
    const highlight = await this.highlightRepo.findOne({
      where: { id: highlightId },
      relations: ['user', 'items', 'items.story', 'items.story.user'],
      order: { items: { orderIndex: 'ASC' } },
    });

    if (!highlight) throw new NotFoundException();

    await this.assertCanViewProfile(highlight.user.id, requesterId);

    return highlight.items.map((item) => item.story).filter(story => !story.deletedAt);
  }

  async searchUsers(query: string, requesterId: number, page: number, limit: number) {
    const offset = (page - 1) * limit;
    const blockedIds = await this.getBlockedUserIds(requesterId);

    const qb = this.userRepo
      .createQueryBuilder('user')
      .leftJoinAndSelect('user.socialProfile', 'profile')
      .where(
        'user.fullName LIKE :q OR user.email LIKE :q',
        { q: `%${query}%` },
      )
      .andWhere('user.id != :requesterId', { requesterId });

    if (blockedIds.length) {
      qb.andWhere('user.id NOT IN (:...blockedIds)', { blockedIds });
    }

    const [users, total] = await qb
      .take(limit)
      .skip(offset)
      .getManyAndCount();

    const userIds = users.map((user) => user.id);
    const relations = userIds.length
      ? await this.followRepo.find({
          where: {
            follower: { id: requesterId },
            following: { id: In(userIds) },
          },
          relations: ['following'],
        })
      : [];
    const relationMap = new Map(
      relations.map((relation) => [relation.following.id, relation.status]),
    );

    return {
      data: users.map((u) => ({
        userId: u.id,
        fullName: u.fullName,
        avatarUrl: u.socialProfile?.avatarUrl || u.avatarUrl,
        bio: u.socialProfile?.bio,
        privacy: u.socialProfile?.privacy || PrivacyLevel.PUBLIC,
        followersCount: u.socialProfile?.followersCount || 0,
        isFollowing: relationMap.get(u.id) === FollowStatus.ACCEPTED,
        isPending: relationMap.get(u.id) === FollowStatus.PENDING,
      })),
      total,
      page,
      limit,
    };
  }

  async archiveExpiredStories(): Promise<void> {
    await this.storyRepo
      .createQueryBuilder()
      .update()
      .set({ isArchived: true })
      .where('expiresAt < :now', { now: new Date() })
      .andWhere('isArchived = false')
      .execute();
  }

  private async assertCanViewProfile(
    targetUserId: number,
    requesterId: number,
  ): Promise<void> {
    if (targetUserId === requesterId) return;
    if (await this.isBlockedBetween(targetUserId, requesterId)) throw new ForbiddenException();

    const profile = await this.profileRepo.findOne({
      where: { user: { id: targetUserId } },
    });

    if (!profile || profile.privacy === PrivacyLevel.PUBLIC) return;

    const follow = await this.getFollowRelation(requesterId, targetUserId);

    if (!follow || follow.status !== FollowStatus.ACCEPTED) {
      throw new ForbiddenException();
    }
  }
}
