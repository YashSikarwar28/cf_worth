import type { Player } from "./scoring";

type Opponent = Pick<Player, "handle" | "rating" | "worth">;

export function battle(a: Opponent, b: Opponent) {
  const gap = a.worth - b.worth;
  const worth =
    gap === 0
      ? "Equal worth"
      : (gap > 0 ? a.handle : b.handle) +
        " leads by $" +
        Math.abs(gap).toLocaleString("en-US");
  if (typeof a.rating !== "number" || typeof b.rating !== "number")
    return { rating: "Both handles need a rating to compete", worth };
  const delta = a.rating - b.rating;
  const rating =
    delta === 0
      ? "Tied at " + a.rating
      : (delta > 0 ? a.handle : b.handle) +
        " wins by " +
        Math.abs(delta) +
        (Math.abs(delta) === 1 ? " point" : " points");
  return { rating, worth };
}
