import { CustomerProvider } from "@/components/customer-provider";

export default async function CustomerLayout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Promise<{ token: string }>;
}) {
  const { token } = await params;
  return <CustomerProvider token={token}>{children}</CustomerProvider>;
}
