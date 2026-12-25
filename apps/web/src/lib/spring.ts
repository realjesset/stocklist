const SETTLED = 1e-4;
/**
 * Less than a pixel or about one, for whatever is on a spring here. The last stretch below it
 * takes as long as all that is seen.
 */
const SEEN = 5e-3;

/** A value that is pulled towards `target`. Little damping makes it swing past. */
export class Spring {
  target: number;
  value: number;
  velocity = 0;
  damping: number;
  stiffness: number;

  constructor(value: number, stiffness: number, damping: number) {
    this.value = value;
    this.target = value;
    this.stiffness = stiffness;
    this.damping = damping;
  }

  step(seconds: number) {
    if (this.settled()) {
      this.value = this.target;
      this.velocity = 0;
      return;
    }
    this.velocity +=
      ((this.target - this.value) * this.stiffness -
        this.velocity * this.damping) *
      seconds;
    this.value += this.velocity * seconds;
    if (this.settled()) {
      this.value = this.target;
      this.velocity = 0;
    }
  }

  /** Goes there without moving. */
  jump(value: number) {
    this.target = value;
    this.value = value;
    this.velocity = 0;
  }

  /** Whether anyone can see it move. It goes on for a while after that. */
  moves() {
    return (
      Math.abs(this.target - this.value) > SEEN ||
      Math.abs(this.velocity) > SEEN * 10
    );
  }

  /** Close enough to `target` and still enough to stop stepping. */
  settled() {
    return (
      Math.abs(this.target - this.value) < SETTLED &&
      Math.abs(this.velocity) < SETTLED
    );
  }
}
