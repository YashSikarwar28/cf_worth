import "./style.css";
export const metadata = {
  title: "CFWorth — How much is your Codeforces worth?",
  description:
    "Create a Codeforces worth card, compare handles and share your results.",
};
export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
