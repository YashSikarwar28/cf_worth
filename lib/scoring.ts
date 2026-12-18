export const valid = /^[a-zA-Z0-9_.-]{1,24}$/;
export const money = (v: number) => "$" + v.toLocaleString("en-US");
export const styles = ["Summit", "Graph", "Ticket", "Mono"];
export const weights = [30, 15, 20, 15, 10, 10];
export type User = {
  handle: string;
  rating?: number;
  maxRating?: number;
  rank?: string;
  titlePhoto?: string;
};
export type Submission = {
  verdict?: string;
  creationTimeSeconds: number;
  problem: {
    contestId?: number;
    problemsetName?: string;
    index: string;
    rating?: number;
  };
};
const unit = (n: number) => Math.max(0, Math.min(1, n));
export function score(
  user: User,
  history: number[],
  submissions: Submission[],
  now = Date.now(),
) {
  const solved = new Map<string, number>(),
    weeks = new Set<number>();
  for (const s of submissions) {
    if (s.verdict !== "OK") continue;
    const p = s.problem;
    const group = p.contestId ?? p.problemsetName;
    if (!group || !p.index || !Number.isFinite(s.creationTimeSeconds))
      throw Error("Invalid problem");
    const key = group + ":" + p.index;
    solved.set(key, Math.max(solved.get(key) ?? 0, p.rating ?? 0));
    const week = Math.floor((now - s.creationTimeSeconds * 1000) / 604800000);
    if (week >= 0 && week < 12) weeks.add(week);
  }
  const bins = [0, 0, 0, 0],
    rated = [...solved.values()].filter((n) => n > 0);
  for (const r of rated) bins[r < 1200 ? 0 : r < 1600 ? 1 : r < 2000 ? 2 : 3]++;
  const difficulty =
    rated.reduce((a, b) => a + unit((b - 800) / 2000), 0) /
    Math.max(25, rated.length);
  const rating = user.rating,
    peak = user.maxRating;
  const parts = [
    unit((rating ?? 0) / 4000),
    unit((peak ?? 0) / 4000),
    Math.sqrt(unit(solved.size / 3000)),
    difficulty,
    Math.sqrt(unit(history.length / 250)),
    weeks.size / 12,
  ];
  const worth = Math.round(
    parts.reduce((sum, x, i) => sum + x * weights[i] * 2000, 0),
  );
  const color =
    rating == null
      ? "#666"
      : rating >= 2400
        ? "#ce1515"
        : rating >= 2100
          ? "#bc5700"
          : rating >= 1900
            ? "#94009c"
            : rating >= 1600
              ? "#124bd7"
              : rating >= 1400
                ? "#007d82"
                : rating >= 1200
                  ? "#087f28"
                  : "#666";
  return {
    handle: user.handle,
    avatar: user.titlePhoto
      ? "/api/avatar?src=" + encodeURIComponent(user.titlePhoto)
      : "/icon.svg",
    rating: rating ?? "—",
    peak: peak ?? "—",
    rank: (user.rank || "Unrated").replace(/\b\w/g, (c) => c.toUpperCase()),
    color,
    worth,
    history,
    contests: history.length,
    solved: solved.size,
    weeks: weeks.size,
    bins,
    unrated: solved.size - rated.length,
    updated: now,
  };
}
export type Player = ReturnType<typeof score>;
