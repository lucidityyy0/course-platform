import { useQuery } from "@tanstack/react-query";
import { api } from "../../api/client";
import type { Certificate } from "../../api/types";
import { Button, Card, Spinner } from "../../components/ui";

export function Certificates() {
  const { data, isLoading } = useQuery({
    queryKey: ["certificates"],
    queryFn: async () =>
      (await api.get<Certificate[]>("/api/certificates/")).data,
  });

  async function download(cert: Certificate) {
    const res = await api.get(`/api/certificates/${cert.id}/download/`, {
      responseType: "blob",
    });
    const url = URL.createObjectURL(res.data as Blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `certificate-${cert.serial}.pdf`;
    a.click();
    URL.revokeObjectURL(url);
  }

  if (isLoading) return <Spinner />;

  return (
    <div className="space-y-6">
      <h1 className="text-3xl font-bold">My Certificates</h1>
      {!data || data.length === 0 ? (
        <Card className="p-10 text-center text-muted">
          Complete a course’s final exam to earn a certificate.
        </Card>
      ) : (
        <div className="grid gap-5 sm:grid-cols-2">
          {data.map((c) => (
            <Card key={c.id} className="space-y-3 p-6">
              <div className="rounded-lg border border-border bg-brand p-6 text-center text-brand-fg">
                <p className="text-xs uppercase tracking-widest opacity-80">
                  Certificate of Completion
                </p>
                <p className="mt-2 text-lg font-semibold">
                  {c.student_name}
                </p>
                <p className="text-sm opacity-90">{c.course_title}</p>
              </div>
              <div className="flex items-center justify-between text-xs text-faint">
                <span>
                  Issued{" "}
                  {new Date(c.issued_at).toLocaleDateString()}
                </span>
                <span>#{c.serial.slice(0, 8)}</span>
              </div>
              <Button className="w-full" onClick={() => download(c)}>
                Download PDF
              </Button>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
