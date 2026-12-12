import { notFound } from "next/navigation";
import Navbar from "@/components/base/Navbar";
import Clashing from "@/components/clash/Clashing";
import { fetchClash } from "@/fetch/clashFetch";
import { checkDateExpiry } from "@/lib/utils";

// Public page shared via "Copy Link": anyone can vote and comment
export default async function ClashPage({ params }: PageProps<"/clash/[id]">) {
  const { id } = await params;
  const clash = await fetchClash(id);

  if (!clash) {
    notFound();
  }

  const expired = checkDateExpiry(clash.expire_at);

  return (
    <div className="container mx-auto px-4">
      <Navbar />
      <div className="mt-4">
        <h1 className="text-2xl lg:text-4xl font-extrabold">{clash.title}</h1>
        <p className="text-lg">{clash.description}</p>
      </div>

      {expired ? (
        <p className="mt-10 text-center text-muted-foreground">
          This clash expired on {new Date(clash.expire_at).toDateString()}. Voting is closed.
        </p>
      ) : clash.ClashItem && clash.ClashItem.length > 0 ? (
        <Clashing clash={clash} />
      ) : (
        <p className="mt-10 text-center text-muted-foreground">
          This clash has no items yet. Check back soon!
        </p>
      )}
    </div>
  );
}
