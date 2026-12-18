import { ImageResponse } from "next/og";

export const alt = "CFWorth — How much is your Codeforces profile worth?";
export const size = { width: 1200, height: 630 };

export default function Preview() {
  const line = "rgba(36,52,75,0.08)";
  return new ImageResponse(
    <div
      style={{
        display: "flex",
        flexDirection: "column",
        width: "100%",
        height: "100%",
        padding: "78px 92px",
        backgroundColor: "#fafaf8",
        color: "#18202d",
        backgroundImage: `linear-gradient(90deg, ${line} 1px, transparent 1px), linear-gradient(${line} 1px, transparent 1px)`,
        backgroundSize: "40px 40px",
      }}
    >
      <div
        style={{
          display: "flex",
          alignItems: "flex-end",
          fontSize: 40,
          marginBottom: 65,
        }}
      >
        {["#f4bb32", "#377bd2", "#dc4444"].map((color, i) => (
          <div
            key={color}
            style={{
              backgroundColor: color,
              width: 14,
              height: [28, 46, 36][i],
              marginRight: 6,
              borderRadius: 3,
            }}
          />
        ))}
        <span style={{ marginLeft: 12 }}>CFWorth</span>
      </div>
      <div style={{ fontSize: 92, letterSpacing: -4 }}>How much is your</div>
      <div style={{ display: "flex", fontSize: 100, letterSpacing: -4 }}>
        <span style={{ color: "#2665bc", marginRight: 25 }}>Codeforces</span>
        worth?
      </div>
      <div style={{ fontSize: 34, marginTop: 46 }}>
        Check your handle. Compare with friends.
      </div>
    </div>,
    size,
  );
}
