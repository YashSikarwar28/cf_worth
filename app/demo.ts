const handles =
  "tourist Benq jiangly Radewoosh Petr ecnerwala rng_58 ksun48 Um_nik misha36 Pashka clover Xylen orzdev neal sunset01 raincoder icefall vector42 binarytree jaycodes softloop maxflow dawnlogic cloudbit winterfox codeleaf tidepool solstice ashcode ember91 nova12 patchwork loophero bitshift zenmode summer01 peachbyte setbit smallprime oakleaf cppcat waves07 mossbyte graphia mintdev maplesky snowyday tinystack sample_dev".split(
    " ",
  );
export const money = (v: number) => "$" + v.toLocaleString("en-US");
export const styles = ["Summit", "Graph", "Ticket", "Mono"];
export function profile(handle: string) {
  const idx = handles.findIndex(
    (h) => h.toLowerCase() === handle.toLowerCase(),
  );
  const seed = Array.from(handle.toLowerCase()).reduce(
    (n, c) => (n * 31 + c.charCodeAt(0)) % 997,
    0,
  );
  const rating =
    idx === 0
      ? 3408
      : idx === 49
        ? 1642
        : idx > 0
          ? 3240 - idx * 31
          : 900 + seed;
  const [rank, color] =
    rating >= 3000
      ? ["Legendary Grandmaster", "#ce1515"]
      : rating >= 2600
        ? ["International Grandmaster", "#ce1515"]
        : rating >= 2400
          ? ["Grandmaster", "#ce1515"]
          : rating >= 2300
            ? ["International Master", "#bc5700"]
            : rating >= 2100
              ? ["Master", "#bc5700"]
              : rating >= 1900
                ? ["Candidate Master", "#94009c"]
                : rating >= 1600
                  ? ["Expert", "#124bd7"]
                  : rating >= 1400
                    ? ["Specialist", "#007d82"]
                    : rating >= 1200
                      ? ["Pupil", "#087f28"]
                      : ["Newbie", "#666"];
  return {
    handle: handles[idx] ?? handle,
    avatar: "/" + (((idx < 0 ? seed : idx) % 10) + 1) + ".jpg",
    rating,
    rank,
    color,
    peak: idx === 0 ? 4009 : idx === 49 ? 1789 : rating + (seed % 245),
    contests: idx === 49 ? 42 : 15 + (seed % 370),
    seed,
    worth:
      [
        148250, 144700, 142300, 138610, 137240, 135800, 134490, 132730, 131960,
        130510,
      ][idx] ??
      (idx === 49
        ? 24680
        : idx < 0
          ? 9000 + seed * 20
          : 129000 - (idx - 10) * 2610),
  };
}
export type Player = ReturnType<typeof profile>;
export const board = handles.map(profile);
