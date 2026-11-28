lock_path, *command = ARGV
abort 'Lock path and command are required' if lock_path.nil? || command.empty?

File.open(lock_path, File::RDWR | File::CREAT, 0o600) do |file|
  abort 'Could not acquire deployment lock' unless file.flock(File::LOCK_EX)
  system(*command)
  exit($?.exitstatus || 1)
end
