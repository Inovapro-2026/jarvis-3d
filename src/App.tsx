import { useEffect, useState } from 'react';
import { OfficeScene } from './components/3d/OfficeScene';
import { Hud } from './components/ui/Hud';
import { ChatPanel } from './components/ui/ChatPanel';
import { startOfficeSimulation, stopOfficeSimulation } from './ai/agents';
import { useOfficeStore } from './stores/officeStore';

export default function App() {
  const [draftPrefix, setDraftPrefix] = useState<string | undefined>(undefined);
  const openChatRoom = useOfficeStore((s) => s.openChatRoom);

  useEffect(() => {
    startOfficeSimulation();
    return () => {
      stopOfficeSimulation();
    };
  }, []);

  const handleSendMessageToAgent = (prefix: string) => {
    setDraftPrefix(prefix);
    openChatRoom();
  };

  return (
    <main className="relative w-screen h-screen overflow-hidden bg-[#0b0d12]">
      <OfficeScene />
      <Hud onSendMessageToAgent={handleSendMessageToAgent} />
      <ChatPanel
        draftPrefix={draftPrefix}
        onConsumeDraft={() => setDraftPrefix(undefined)}
      />
    </main>
  );
}
