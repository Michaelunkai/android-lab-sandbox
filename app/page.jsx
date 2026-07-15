export default function HomePage() {
  return (
    <main style={{ width: "100vw", height: "100vh", overflow: "hidden", background: "#f5f7fb" }}>
      <iframe
        src="/index.html"
        title="Android Lab workspace"
        style={{ display: "block", width: "100%", height: "100%", border: 0 }}
      />
    </main>
  );
}
