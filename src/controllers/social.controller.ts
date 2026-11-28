import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  ParseIntPipe,
  Patch,
  Post,
  Query,
  Req,
  UseGuards,
} from '@nestjs/common';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { RolesGuard } from '../auth/roles.guard';
import { Roles } from '../auth/roles.decorator';
import { RequestWithUser } from '../auth/interfaces/request-with-user.interface';
import { SocialService } from '../services/social.service';
import {
  CreateCommentDto,
  CreateHighlightDto,
  CreatePostDto,
  CreateSocialReportDto,
  CreateStoryDto,
  ToggleLikeDto,
  UpdateSocialProfileDto,
  UploadMediaDto,
} from '../dtos/social.dto';

@Controller('social')
@UseGuards(JwtAuthGuard)
export class SocialController {
  constructor(private readonly socialService: SocialService) {}

  @Get('profile/:userId')
  getProfile(
    @Req() req: RequestWithUser,
    @Param('userId', ParseIntPipe) userId: number,
  ) {
    return this.socialService.getSocialProfile(userId, req.user.userId);
  }

  @Patch('profile')
  updateProfile(
    @Req() req: RequestWithUser,
    @Body() dto: UpdateSocialProfileDto,
  ) {
    return this.socialService.updateSocialProfile(req.user.userId, dto);
  }

  @Post('media/presign')
  getPresignedUrl(@Req() req: RequestWithUser, @Body() dto: UploadMediaDto) {
    console.log('media/presign');
    return this.socialService.getPresignedUploadUrl(req.user.userId, dto);
  }

  @Get('moderation/hidden')
  @UseGuards(RolesGuard)
  @Roles('admin')
  getHiddenPosts(
    @Query('page', ParseIntPipe) page = 1,
    @Query('limit', ParseIntPipe) limit = 20,
  ) {
    return this.socialService.getHiddenPosts(page, Math.min(limit, 50));
  }

  @Patch('moderation/posts/:postId/restore')
  @UseGuards(RolesGuard)
  @Roles('admin')
  restoreHiddenPost(@Param('postId', ParseIntPipe) postId: number) {
    return this.socialService.restoreHiddenPost(postId);
  }

  @Delete('moderation/posts/:postId')
  @UseGuards(RolesGuard)
  @Roles('admin')
  deletePostAsAdmin(@Param('postId', ParseIntPipe) postId: number) {
    return this.socialService.deletePostAsAdmin(postId);
  }

  @Post('reports')
  reportTarget(
    @Req() req: RequestWithUser,
    @Body() dto: CreateSocialReportDto,
  ) {
    return this.socialService.reportTarget(req.user.userId, dto);
  }

  @Post('blocks/:userId')
  blockUser(
    @Req() req: RequestWithUser,
    @Param('userId', ParseIntPipe) userId: number,
  ) {
    return this.socialService.blockUser(req.user.userId, userId);
  }

  @Delete('blocks/:userId')
  unblockUser(
    @Req() req: RequestWithUser,
    @Param('userId', ParseIntPipe) userId: number,
  ) {
    return this.socialService.unblockUser(req.user.userId, userId);
  }

  @Post('follow/:userId')
  follow(
    @Req() req: RequestWithUser,
    @Param('userId', ParseIntPipe) userId: number,
  ) {
    return this.socialService.sendFollowRequest(req.user.userId, userId);
  }

  @Post('follow/:userId/accept')
  acceptFollow(
    @Req() req: RequestWithUser,
    @Param('userId', ParseIntPipe) followerId: number,
  ) {
    return this.socialService.acceptFollowRequest(req.user.userId, followerId);
  }

  @Delete('follow/:userId/reject')
  rejectFollow(
    @Req() req: RequestWithUser,
    @Param('userId', ParseIntPipe) followerId: number,
  ) {
    return this.socialService.rejectFollowRequest(req.user.userId, followerId);
  }

  @Delete('follow/:userId')
  unfollow(
    @Req() req: RequestWithUser,
    @Param('userId', ParseIntPipe) userId: number,
  ) {
    return this.socialService.unfollowUser(req.user.userId, userId);
  }

  @Get('follow/pending')
  getPendingRequests(@Req() req: RequestWithUser) {
    return this.socialService.getPendingRequests(req.user.userId);
  }

  @Get('follow/followers/:userId')
  getFollowers(
    @Req() req: RequestWithUser,
    @Param('userId', ParseIntPipe) userId: number,
  ) {
    return this.socialService.getFollowers(userId, req.user.userId);
  }

  @Get('follow/following/:userId')
  getFollowing(
    @Req() req: RequestWithUser,
    @Param('userId', ParseIntPipe) userId: number,
  ) {
    return this.socialService.getFollowing(userId, req.user.userId);
  }

  @Post('posts')
  createPost(@Req() req: RequestWithUser, @Body() dto: CreatePostDto) {
    return this.socialService.createPost(req.user.userId, dto);
  }

  @Delete('posts/:postId')
  deletePost(
    @Req() req: RequestWithUser,
    @Param('postId', ParseIntPipe) postId: number,
  ) {
    return this.socialService.deletePost(req.user.userId, postId);
  }

  @Get('feed')
  getFeed(
    @Req() req: RequestWithUser,
    @Query('page', ParseIntPipe) page = 1,
    @Query('limit', ParseIntPipe) limit = 20,
  ) {
    return this.socialService.getFeed(
      req.user.userId,
      page,
      Math.min(limit, 50),
    );
  }

  @Get('explore')
  getExplore(
    @Req() req: RequestWithUser,
    @Query('page', ParseIntPipe) page = 1,
    @Query('limit', ParseIntPipe) limit = 20,
  ) {
    return this.socialService.getExplorePosts(
      req.user.userId,
      page,
      Math.min(limit, 50),
    );
  }

  @Get('users/:userId/posts')
  getUserPosts(
    @Req() req: RequestWithUser,
    @Param('userId', ParseIntPipe) userId: number,
    @Query('page', ParseIntPipe) page = 1,
    @Query('limit', ParseIntPipe) limit = 20,
  ) {
    return this.socialService.getUserPosts(
      userId,
      req.user.userId,
      page,
      Math.min(limit, 50),
    );
  }

  @Post('stories')
  createStory(@Req() req: RequestWithUser, @Body() dto: CreateStoryDto) {
    return this.socialService.createStory(req.user.userId, dto);
  }

  @Get('stories/feed')
  getStoriesFeed(@Req() req: RequestWithUser) {
    return this.socialService.getActiveStories(req.user.userId);
  }

  @Get('stories/archived')
  getArchivedStories(@Req() req: RequestWithUser) {
    return this.socialService.getArchivedStories(req.user.userId);
  }

  @Post('stories/:storyId/view')
  viewStory(
    @Req() req: RequestWithUser,
    @Param('storyId', ParseIntPipe) storyId: number,
  ) {
    return this.socialService.viewStory(req.user.userId, storyId);
  }

  @Get('stories/:storyId/viewers')
  getStoryViewers(
    @Req() req: RequestWithUser,
    @Param('storyId', ParseIntPipe) storyId: number,
  ) {
    return this.socialService.getStoryViewers(req.user.userId, storyId);
  }

  @Delete('stories/:storyId')
  deleteStory(
    @Req() req: RequestWithUser,
    @Param('storyId', ParseIntPipe) storyId: number,
  ) {
    return this.socialService.deleteStory(req.user.userId, storyId);
  }

  @Post('likes')
  toggleLike(@Req() req: RequestWithUser, @Body() dto: ToggleLikeDto) {
    return this.socialService.toggleLike(
      req.user.userId,
      dto.targetId,
      dto.targetType,
    );
  }

  @Post('comments')
  addComment(
    @Req() req: RequestWithUser,
    @Body() dto: CreateCommentDto & { postId: number },
  ) {
    return this.socialService.addComment(req.user.userId, dto.postId, dto);
  }

  @Get('comments/:postId')
  getComments(
    @Req() req: RequestWithUser,
    @Param('postId', ParseIntPipe) postId: number,
    @Query('page', ParseIntPipe) page = 1,
    @Query('limit', ParseIntPipe) limit = 30,
  ) {
    return this.socialService.getComments(
      postId,
      req.user.userId,
      page,
      Math.min(limit, 100),
    );
  }

  @Delete('comments/:commentId')
  deleteComment(
    @Req() req: RequestWithUser,
    @Param('commentId', ParseIntPipe) commentId: number,
  ) {
    return this.socialService.deleteComment(req.user.userId, commentId);
  }

  @Post('highlights')
  createHighlight(
    @Req() req: RequestWithUser,
    @Body() dto: CreateHighlightDto,
  ) {
    return this.socialService.createHighlight(req.user.userId, dto);
  }

  @Post('highlights/:id/stories')
  addToHighlight(
    @Req() req: RequestWithUser,
    @Param('id', ParseIntPipe) highlightId: number,
    @Body('storyId', ParseIntPipe) storyId: number,
  ) {
    return this.socialService.addStoryToHighlight(
      req.user.userId,
      highlightId,
      storyId,
    );
  }

  @Get('highlight/:highlightId/stories')
  getHighlightStories(
    @Req() req: RequestWithUser,
    @Param('highlightId', ParseIntPipe) highlightId: number,
  ) {
    return this.socialService.getHighlightStories(highlightId, req.user.userId);
  }

  @Get('highlights/:userId')
  getHighlights(
    @Req() req: RequestWithUser,
    @Param('userId', ParseIntPipe) userId: number,
  ) {
    return this.socialService.getHighlights(userId, req.user.userId);
  }

  @Delete('highlights/:id')
  deleteHighlight(
    @Req() req: RequestWithUser,
    @Param('id', ParseIntPipe) highlightId: number,
  ) {
    return this.socialService.deleteHighlight(req.user.userId, highlightId);
  }

  @Get('users/search')
  searchUsers(
    @Req() req: RequestWithUser,
    @Query('q') query: string,
    @Query('page', ParseIntPipe) page = 1,
    @Query('limit', ParseIntPipe) limit = 20,
  ) {
    return this.socialService.searchUsers(
      query || '',
      req.user.userId,
      page,
      Math.min(limit, 50),
    );
  }
}
