export default function NotFound() {
  return (
    <main className="mx-auto flex min-h-dvh max-w-xl flex-col items-center justify-center gap-4 px-6 text-center">
      <h1 className="text-2xl font-semibold">Sayfa bulunamadı · Page not found</h1>
      <a className="font-medium text-accent underline underline-offset-4" href="/kariyer-asistani/">
        Kariyer Asistanı
      </a>
    </main>
  );
}
