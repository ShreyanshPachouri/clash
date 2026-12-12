import { notFound } from "next/navigation";
import { getServerSession } from "next-auth";
import { authOptions, type CustomSession } from "@/app/api/auth/[...nextauth]/options";
import Navbar from "@/components/base/Navbar";
import AddClashItems from "@/components/clash/AddClashItems";
import ViewClashItems from "@/components/clash/ViewClashItems";
import { fetchClash } from "@/fetch/clashFetch";

// Owner page: upload the two items, then watch live results
export default async function ClashItemsPage({ params }: PageProps<"/clash/items/[id]">) {
  const { id } = await params;
  const session: CustomSession | null = await getServerSession(authOptions);
  const clash = await fetchClash(id);

  if (!clash || Number(session?.user?.id) !== clash.user_id) {
    notFound();
  }

  return (
    <div className="container mx-auto px-4">
      <Navbar />
      <div className="mt-4">
        <h1 className="text-2xl lg:text-4xl font-extrabold">{clash.title}</h1>
        <p className="text-lg">{clash.description}</p>
      </div>

      {clash.ClashItem && clash.ClashItem.length > 0 ? (
        <ViewClashItems clash={clash} />
      ) : (
        <AddClashItems token={session?.user?.token ?? ""} clashId={id} />
      )}
    </div>
  );
}
