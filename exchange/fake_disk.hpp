#pragma once
#include "disk.hpp"
#include "rng.hpp"

// A pretend disk that loses unsaved bytes when the power goes, just like a real one.
class FakeDisk : public Disk {
 public:
  void append(const std::string& bytes) override { waiting_ += bytes; }
  bool sync() override { saved_ += waiting_; waiting_.clear(); return true; }
  std::string read_all() override { return saved_ + waiting_; }
  void cut(std::size_t size) override { sync(); saved_.resize(size); }

  // Some unsaved bytes may have reached the disk, and the last record may be torn in half.
  void lose_power(Rng& rng) {
    saved_ += waiting_.substr(0, std::size_t(rng.range(0, std::int64_t(waiting_.size()))));
    waiting_.clear();
  }
  void damage(std::size_t byte) { saved_[byte] = char(saved_[byte] ^ 1); }
  std::size_t saved_bytes() const { return saved_.size(); }

 private:
  std::string saved_, waiting_;
};
