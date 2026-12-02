import { PointerExample } from '@/components/home/PointerExample';
import { DefinitionCards } from '@/components/home/DefinitionCards';

export default function HomePage() {
  return (
    <div className="flex flex-col lg:h-[calc(100dvh-68px-48px)]">
      <DefinitionCards />

      <PointerExample />
    </div>
  );
}
