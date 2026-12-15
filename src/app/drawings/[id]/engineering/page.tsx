import EngineeringPage from '@/features/engineering/EngineeringPage';

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <EngineeringPage id={id} />;
}
