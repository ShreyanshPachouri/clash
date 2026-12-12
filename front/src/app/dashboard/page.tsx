import { getServerSession } from "next-auth";
import { authOptions, type CustomSession } from "../api/auth/[...nextauth]/options";
import Navbar from "@/components/base/Navbar";
import AddClash from "@/components/clash/AddClash";
import ClashCard from "@/components/clash/ClashCard";
import { fetchClashs } from "@/fetch/clashFetch";

export default async function Dashboard() {
  const session: CustomSession | null = await getServerSession(authOptions);
  const token = session?.user?.token ?? "";
  const clashs = await fetchClashs(token);

  return (
    <div className="container mx-auto px-4">
      <Navbar />
      <div className="text-end mt-4">
        <AddClash token={token} />
      </div>

      {clashs.length === 0 ? (
        <p className="text-center text-muted-foreground mt-10">
          No clashes yet. Create your first one!
        </p>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 mt-4">
          {clashs.map((item) => (
            <ClashCard clash={item} key={item.id} token={token} />
          ))}
        </div>
      )}
    </div>
  );
}
