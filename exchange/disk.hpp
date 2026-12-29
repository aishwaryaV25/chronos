#pragma once
#include <fcntl.h>
#include <stdexcept>
#include <string>
#include <unistd.h>

// Everything the log needs from a disk.
struct Disk {
  virtual ~Disk() = default;
  virtual void append(const std::string& bytes) = 0;
  virtual bool sync() = 0;                        // true once the bytes are really saved
  virtual std::string read_all() = 0;
  virtual void cut(std::size_t size) = 0;         // keep only the first `size` bytes
};

// A real file, on Linux or Mac.
class FileDisk : public Disk {
 public:
  explicit FileDisk(const std::string& path)
      : fd_(::open(path.c_str(), O_RDWR | O_CREAT | O_APPEND, 0644)) {
    if (fd_ < 0) throw std::runtime_error("Cannot open " + path);
  }
  ~FileDisk() override { ::close(fd_); }
  FileDisk(const FileDisk&) = delete;
  FileDisk& operator=(const FileDisk&) = delete;

  void append(const std::string& bytes) override {
    std::size_t done = 0;
    while (done < bytes.size()) {
      const auto n = ::write(fd_, bytes.data() + done, bytes.size() - done);
      if (n <= 0) throw std::runtime_error("Cannot write to the log");
      done += std::size_t(n);
    }
  }
  bool sync() override { return ::fsync(fd_) == 0; }
  std::string read_all() override {
    std::string all(std::size_t(::lseek(fd_, 0, SEEK_END)), '\0');
    if (::pread(fd_, all.data(), all.size(), 0) != ssize_t(all.size()))
      throw std::runtime_error("Cannot read the log");
    return all;
  }
  void cut(std::size_t size) override {
    if (::ftruncate(fd_, off_t(size)) != 0) throw std::runtime_error("Cannot repair the log");
  }

 private:
  int fd_;
};
