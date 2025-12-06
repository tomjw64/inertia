pub struct BucketingPriorityQueue<T> {
  buckets: Vec<Vec<T>>,
  current_bucket: usize,
  capacity_per_bucket: usize,
}

impl<T> BucketingPriorityQueue<T> {
  pub fn with_capacities(
    capacity: usize,
    capacity_per_bucket: usize,
  ) -> BucketingPriorityQueue<T> {
    BucketingPriorityQueue {
      buckets: Vec::with_capacity(capacity),
      current_bucket: 0,
      capacity_per_bucket,
    }
  }

  pub fn push(&mut self, value: T, priority: usize) {
    if self.buckets.len() <= priority {
      // resize_with also calls reserve, but the compiler only drops the bounds
      // check if we explicitly call reserve first
      self.buckets.reserve(priority + 1 - self.buckets.len());
      self.buckets.resize_with(priority + 1, || {
        Vec::with_capacity(self.capacity_per_bucket)
      });
    }
    if priority < self.current_bucket {
      self.current_bucket = priority;
    }
    self.buckets[priority].push(value);
  }

  pub fn pop(&mut self) -> Option<T> {
    while self.current_bucket < self.buckets.len() {
      if let value @ Some(_) = self.buckets[self.current_bucket].pop() {
        return value;
      }
      self.current_bucket += 1;
    }
    None
  }
}
