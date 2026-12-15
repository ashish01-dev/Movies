export default function Template({ children }: { children: React.ReactNode }) {
  // Intentionally instant: no route fade. Perceived speed > decoration.
  return <>{children}</>;
}
