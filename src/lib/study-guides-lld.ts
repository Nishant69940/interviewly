import type { TopicGuide } from "./study-guides-core";

export const LLD_TOPIC_GUIDES: Record<string, TopicGuide> = {
  // ===================== SYSTEM DESIGN (LLD) (1..6) =====================
  "lld:1": {
    underTheHood: [
      "Low-Level Design (LLD) interviews evaluate whether your code stays clean when product requirements change six months later. Always spend the first 3 minutes clarifying scope (actors, concurrency, scale bounds) before naming a single class.",
      "Separate Entities (objects with persistent identity like BookingId or UserId) from Value Objects (immutable domain quantities like Money(amountPaise, currency) or TimeSlot(start, end)) so equality and invariants stay bug-free.",
      "Push business rules behind small, cohesive interfaces and wire dependencies via constructors (Dependency Injection). Avoid 'God Services' that mix validation, pricing math, database queries, and notification formatting in one 600-line class.",
    ],
    comparisonTable: {
      title: "Entity vs. Value Object vs. Domain Service",
      headers: ["Building Block", "Identity", "Mutability", "LLD Example"],
      rows: [
        ["Entity", "Unique ID (persists over time)", "Controlled state transitions", "ParkingTicket, Booking, Order"],
        ["Value Object", "Defined purely by attributes", "Strictly immutable", "Money(paise, INR), SeatCoord(row, col)"],
        ["Repository", "Persistence boundary", "Stateless interface", "BookingRepository (in-memory or SQL)"],
        ["Strategy / Policy", "Swappable business rule", "Stateless / injectable", "WeekendSurgePricing, NearestSlotStrategy"],
      ],
    },
    codeOrTrace: {
      title: "Clean Value Object + Interface Seam (TypeScript)",
      lang: "TypeScript",
      code: `// Immutable Value Object prevents negative amounts & float drift
class Money {
  private constructor(readonly paise: number, readonly currency: "INR" | "USD") {}
  static ofRupees(rupees: number): Money {
    if (rupees < 0) throw new Error("Amount cannot be negative");
    return new Money(Math.round(rupees * 100), "INR");
  }
  add(other: Money): Money {
    if (this.currency !== other.currency) throw new Error("Currency mismatch");
    return new Money(this.paise + other.paise, this.currency);
  }
}

// Open/Closed seam: adding festival discounts never edits CheckoutService
interface PricingStrategy {
  calculate(base: Money, durationMin: number): Money;
}`,
    },
    followUps: [
      {
        question: "How do you avoid over-engineering a 45-minute LLD machine-coding round?",
        answer: "Only introduce an interface or pattern where requirements explicitly hint at variation (e.g., multiple payment modes, pricing policies, or allocation algorithms). Keep core entities simple and state which future extensions your seams unlock.",
      },
      {
        question: "Why use composition + small interfaces instead of a 4-level class inheritance hierarchy?",
        answer: "Deep inheritance couples subclasses to parent internals (fragile base class problem) and breaks when a new entity combines two orthogonal behaviors (e.g., an EV-charging compact spot). Composition lets you mix PricingStrategy + SlotFilter cleanly at runtime.",
      },
    ],
  },
  "lld:2": {
    underTheHood: [
      "Classic machine-coding problems (Parking Lot, Elevator Controller, Vending Machine) test whether you can model finite lifecycles and interchangeable policies without giant nested if/else chains.",
      "Use the Strategy Pattern for allocation and pricing (NearestEntranceStrategy, LeastLoadedFloorStrategy, HourlyTieredPricing) so adding EV-only bays or weekend pricing requires adding one class—zero edits to ParkingLot.",
      "Use the State Pattern for strict lifecycle transitions (Ticket: ACTIVE → PAID → EXITED; Elevator: IDLE → MOVING_UP → DOOR_OPEN → MAINTENANCE) so invalid transitions (e.g., exiting an unpaid ticket) fail fast with explicit domain errors.",
    ],
    comparisonTable: {
      title: "Elevator & Parking Lot Allocation Strategies",
      headers: ["Strategy", "Data Structure", "Time Complexity", "Best Fit"],
      rows: [
        ["Nearest to Entrance", "Min-Heap per entry gate", "O(log S) assign / free", "Multi-gate mall parking lots"],
        ["Lowest Floor First", "Sorted floor buckets", "O(F) scan", "Simple single-entry garages"],
        ["Elevator SCAN (Look)", "Two priority queues (up/down)", "O(log R) per request", "Prevents starvation at extreme floors"],
        ["Nearest Idle Car", "Linear scan over E elevators", "O(E) (E is tiny, ≤20)", "Low-traffic office buildings"],
      ],
    },
    codeOrTrace: {
      title: "Strategy + Min-Heap Slot Allocator (TypeScript)",
      lang: "TypeScript",
      code: `type VehicleType = "BIKE" | "CAR" | "EV_CAR" | "TRUCK";

interface SlotAllocationStrategy {
  allocate(vehicleType: VehicleType, gateId: string): ParkingSpot | null;
  release(spot: ParkingSpot): void;
}

class ParkingLot {
  constructor(
    private readonly allocator: SlotAllocationStrategy,
    private readonly pricing: PricingStrategy
  ) {}

  park(vehicle: Vehicle, gateId: string): Ticket {
    const spot = this.allocator.allocate(vehicle.type, gateId);
    if (!spot) throw new Error(\`No free \${vehicle.type} spot available\`);
    spot.occupy(vehicle);
    return Ticket.issue(vehicle.plate, spot.id, Date.now());
  }
}`,
    },
    followUps: [
      {
        question: "What happens when two cars arrive at Gate A and Gate B simultaneously for the last free spot?",
        answer: "Spot allocation must be atomic: synchronize the allocator's free-spot pool (per-vehicle-type lock or concurrent priority queue) so two threads never dequeue the same spot, while keeping exit-fee calculation outside the critical section to minimize contention.",
      },
      {
        question: "How would you extend the Parking Lot to support EV charging billed per kWh without modifying existing car logic?",
        answer: "Introduce an EvChargingSpot decorator or optional MeteredAddon interface on spots, and compose an EvPricingStrategy that adds base parking fee + (kWhConsumed × tariff) cleanly behind PricingStrategy.",
      },
    ],
  },
  "lld:3": {
    underTheHood: [
      "Ticket booking (BookMyShow / IRCTC) and flash-sale inventory systems fail in production when two users read `seat.status === 'AVAILABLE'` concurrently and both proceed to payment—creating a classic Check-Then-Act race condition.",
      "A two-phase reservation lifecycle (`AVAILABLE → HELD (expiresAt) → BOOKED`) solves checkout latency: a user acquires a short-lived hold (e.g., 7 minutes) so payment gateway latency never holds a database row lock open.",
      "Compare Optimistic Concurrency Control (`UPDATE seats SET status='HELD', version=version+1 WHERE id=? AND version=?`) vs Pessimistic Locking (`SELECT ... FOR UPDATE`). Optimistic CAS scales under low contention; pessimistic locks avoid retry storms on extreme hot spots (1000 users clicking seat A1).",
    ],
    comparisonTable: {
      title: "Concurrency Control for Seat Booking & Inventory",
      headers: ["Mechanism", "How Double-Booking Is Prevented", "Contention Profile", "Main Pitfall"],
      rows: [
        ["Optimistic Lock (CAS version)", "Conditional UPDATE checks version = expected", "Low–medium contention", "High retry rate during flash sales"],
        ["Pessimistic Lock (FOR UPDATE)", "DB locks row until short transaction commits", "High hot-spot contention", "Deadlocks if multi-seat locks aren't sorted by seatId!"],
        ["Two-Phase Hold + TTL", "Atomic hold record with expiresAt timestamp", "Real checkout flows (5–10 min)", "Need lazy expiry check + background reaper"],
        ["Distributed Lock (Redis NX PX)", "Key seat:{id} set atomically with TTL", "Multi-instance web servers", "Must pair with DB unique constraint / fencing token"],
      ],
    },
    codeOrTrace: {
      title: "Deadlock-Free Multi-Seat Hold with Sorted Lock Order",
      lang: "TypeScript",
      code: `// CRITICAL: Always sort seatIds before locking to eliminate Circular Wait!
async function holdSeats(showId: string, seatIds: string[], userId: string, ttlMs = 420_000) {
  const orderedIds = [...new Set(seatIds)].sort();
  const now = Date.now();

  return db.transaction(async (tx) => {
    const seats = await tx.lockSeatsForUpdate(showId, orderedIds);
    for (const seat of seats) {
      const expired = seat.status === "HELD" && (seat.holdExpiresAt ?? 0) < now;
      if (seat.status !== "AVAILABLE" && !expired) {
        throw new ConflictError(\`Seat \${seat.id} is already taken\`);
      }
    }
    return tx.markHeld(orderedIds, userId, now + ttlMs);
  });
}`,
    },
    followUps: [
      {
        question: "Why did we sort `seatIds` before acquiring row locks in a multi-seat booking?",
        answer: "If User A books [A1, A2] while User B books [A2, A1], locking in request order causes a classic circular-wait deadlock. Sorting seat IDs globally guarantees every transaction acquires locks in identical order, making deadlocks impossible.",
      },
      {
        question: "What if the payment gateway succeeds 2 seconds AFTER the user's 7-minute seat hold expired?",
        answer: "On payment confirmation, verify the booking is still HELD by that user and not re-allocated; if another user already booked the seat, transition the late payment into an automatic REFUND_PENDING state rather than silently double-booking.",
      },
    ],
  },
  "lld:4": {
    underTheHood: [
      "Rate limiters and in-memory caches are the two most common algorithmic LLD rounds because they combine O(1) data structures with real-time clock and concurrency constraints.",
      "An O(1) LRU Cache combines a HashMap (`key → Node`) with a Doubly Linked List (head = most recently used, tail = least recently used) using sentinel dummy head/tail nodes so `moveToFront()` and `evictTail()` never have null-pointer edge cases.",
      "For Rate Limiting: Fixed Window suffers from 2× boundary bursts; Sliding Window Log gives exact enforcement at O(requests) memory; Token Bucket allows controlled short bursts with O(1) memory per key (storing only `tokens` + `lastRefillTs`, refilled lazily on each request without background timers).",
    ],
    comparisonTable: {
      title: "Rate Limiting Algorithms Trade-Off Matrix",
      headers: ["Algorithm", "Memory / Key", "Boundary Burst Issue?", "Best Use Case"],
      rows: [
        ["Fixed Window Counter", "O(1) (1 counter)", "Yes — up to 2× at window edge", "Simple quota caps where slight spikes are OK"],
        ["Sliding Window Log", "O(N) timestamps", "No (exact)", "Strict low-volume security endpoints (OTP/login)"],
        ["Sliding Window Counter", "O(1) (2 counters)", "Negligible (~0.003% error)", "High-throughput API gateways (Cloudflare style)"],
        ["Token Bucket", "O(1) (tokens + ts)", "Allows bounded burst = capacity", "Public REST APIs needing smooth bursts (Stripe/AWS)"],
      ],
    },
    codeOrTrace: {
      title: "Lazy-Refill Token Bucket Rate Limiter (O(1) Space)",
      lang: "TypeScript",
      code: `class TokenBucketLimiter {
  private buckets = new Map<string, { tokens: number; lastRefillMs: number }>();

  constructor(private readonly capacity: number, private readonly refillPerSec: number) {}

  allow(clientKey: string, nowMs = Date.now()): boolean {
    const state = this.buckets.get(clientKey) ?? { tokens: this.capacity, lastRefillMs: nowMs };
    const elapsedSec = Math.max(0, (nowMs - state.lastRefillMs) / 1000);
    const refilled = Math.min(this.capacity, state.tokens + elapsedSec * this.refillPerSec);

    if (refilled < 1) {
      this.buckets.set(clientKey, { tokens: refilled, lastRefillMs: nowMs });
      return false;
    }
    this.buckets.set(clientKey, { tokens: refilled - 1, lastRefillMs: nowMs });
    return true;
  }
}`,
    },
    followUps: [
      {
        question: "How do you prevent an in-memory Rate Limiter or TTL Cache from leaking unbounded memory over 30 days?",
        answer: "Bind the map with an LRU eviction ceiling (maxKeys) and combine lazy TTL expiry on read with periodic probabilistic sampling (like Redis's active expiry loop: sample 20 random keys every 100 ms and purge expired ones).",
      },
      {
        question: "Why does `Date.now()` carry a subtle bug in token-bucket refill math, and how do you fix it?",
        answer: "Wall-clock time (`Date.now()`) can jump backward during NTP clock adjustments. Use a monotonic clock (`performance.now()` or `process.hrtime.bigint()`) on a single node, or centralize timestamps in a Redis Lua script across distributed nodes.",
      },
    ],
  },
  "lld:5": {
    underTheHood: [
      "Expense splitters (Splitwise) and wallet/payment engines require exact monetary math, auditable history, and safe retry handling—floating-point math (`0.1 + 0.2 = 0.30000000000000004`) is an immediate red flag in any fintech LLD interview.",
      "Store amounts in smallest integer currency units (paise / cents) and allocate rounding remainders deterministically (e.g., splitting ₹100 among 3 people assigns ₹33.34, ₹33.33, ₹33.33 so `Σ shares === total` invariant ALWAYS holds).",
      "Model payments as an explicit finite state machine (`INITIATED → AUTHORIZED → CAPTURED | FAILED → REFUNDED`) protected by an Idempotency-Key table so network retries never double-debit a customer.",
    ],
    comparisonTable: {
      title: "Splitwise & Ledger Design Decisions",
      headers: ["Concern", "Naive Approach (Pitfall)", "Production LLD Approach"],
      rows: [
        ["Currency Math", "IEEE-754 float/double", "Integer minor units (paise) + remainder distribution"],
        ["Balance Storage", "Mutate balance column directly", "Append-only Ledger Entries + cached balance projection"],
        ["Split Rules", "if (type === 'EXACT') ... else if ...", "SplitStrategy interface (Equal, Exact, Percent, Shares)"],
        ["Retry Safety", "Trust client not to double-click", "Unique Idempotency-Key returning stored response"],
      ],
    },
    codeOrTrace: {
      title: "Exact-Sum Equal Split + Idempotent Expense Creation",
      lang: "TypeScript",
      code: `// Guarantees sum(shares) === totalPaise with zero floating-point drift
function splitEquallyPaise(totalPaise: number, memberIds: string[]): Map<string, number> {
  const n = memberIds.length;
  const base = Math.floor(totalPaise / n);
  let remainder = totalPaise - base * n;
  const shares = new Map<string, number>();

  for (const id of memberIds) {
    const extra = remainder > 0 ? 1 : 0;
    shares.set(id, base + extra);
    remainder -= extra;
  }
  return shares;
}`,
    },
    followUps: [
      {
        question: "How does Splitwise's 'Simplify Debts' algorithm work, and what is its complexity?",
        answer: "First compute each user's net balance (`totalPaid - totalOwed`). Finding the globally minimum number of settlement transactions is NP-complete (Subset Sum reduction), so production systems use a greedy max-creditor / max-debtor two-heap matching in O(U log U) time that settles all balances in at most U − 1 transactions.",
      },
      {
        question: "What happens if a client sends the same Idempotency-Key twice with DIFFERENT payment amounts?",
        answer: "Store a hash of the request payload alongside the idempotency key. If the key matches with the same payload hash, replay the original response; if the payload differs, immediately reject with `422 Unprocessable Entity` / `409 Conflict`.",
      },
    ],
  },
  "lld:6": {
    underTheHood: [
      "Notification systems, audit loggers, and webhook dispatchers must decouple core business workflows (e.g., placing an order) from slow, failure-prone downstream channels (Email SMTP, SMS gateway, Push).",
      "Combine Observer / Event Bus for internal decoupling with a pluggable `NotificationChannel` interface (EmailChannel, SmsChannel, PushChannel) and a UserPreferenceFilter (quiet hours, opt-outs, per-channel rate limits).",
      "Never retry failed third-party deliveries synchronously in an infinite loop: use bounded retries with Exponential Backoff + Full Jitter (`random(0, base * 2^attempt)`) to prevent thundering herds, and route poison messages to a Dead-Letter Queue (DLQ) for inspection and replay.",
    ],
    comparisonTable: {
      title: "Retry & Failure Isolation Patterns in Event-Driven LLD",
      headers: ["Mechanism", "Purpose", "Failure Mode Prevented"],
      rows: [
        ["Async Queue / Event Bus", "Decouple producer latency from SMTP/SMS", "Checkout hanging when email provider slows down"],
        ["Exponential Backoff + Jitter", "Spread retries over randomized intervals", "Thundering herd hammering a recovering provider"],
        ["Circuit Breaker", "Fast-fail when downstream error rate spikes", "Thread pool exhaustion across the whole app"],
        ["Dead-Letter Queue (DLQ)", "Quarantine messages exceeding max retries", "One malformed payload blocking the entire queue"],
      ],
    },
    codeOrTrace: {
      title: "Pluggable Channel Dispatcher with Backoff & DLQ Seam",
      lang: "TypeScript",
      code: `interface NotificationChannel {
  readonly kind: "EMAIL" | "SMS" | "PUSH";
  send(recipient: string, payload: NotificationPayload): Promise<void>;
}

async function deliverWithRetry(
  channel: NotificationChannel,
  job: NotificationJob,
  dlq: DeadLetterStore,
  maxAttempts = 3
): Promise<void> {
  for (let attempt = 0; attempt < maxAttempts; attempt++) {
    try {
      await channel.send(job.recipient, job.payload);
      return;
    } catch (err) {
      if (attempt === maxAttempts - 1) {
        await dlq.push({ job, channel: channel.kind, error: String(err) });
        return;
      }
      const capMs = Math.min(8000, 250 * 2 ** attempt);
      await sleep(Math.floor(Math.random() * capMs)); // Full jitter
    }
  }
}`,
    },
    followUps: [
      {
        question: "Why add random jitter to exponential backoff instead of fixed 1s → 2s → 4s delays?",
        answer: "If 5,000 requests fail simultaneously during a brief SMS provider outage, fixed exponential backoff makes all 5,000 workers retry in lockstep at t+1s, t+3s, and t+7s—repeatedly knocking the provider back offline. Jitter spreads retries smoothly across the interval.",
      },
      {
        question: "How do you guarantee a user doesn't receive duplicate OTP/order emails under at-least-once delivery?",
        answer: "Attach a deterministic `eventId` (e.g., `order_confirmed:{orderId}:EMAIL`) and check a deduplication log (unique DB key or Redis `SET NX EX`) before calling the external provider, making consumer delivery idempotent.",
      },
    ],
  },
};
