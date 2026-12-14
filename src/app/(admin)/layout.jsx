import Footer from '@/components/layout/Footer';
import TopNavigationBar from '@/components/layout/TopNavigationBar/page';
import VerticalNavigationBar from '@/components/layout/VerticalNavigationBar/page';
import AuthProtectionWrapper from '@/components/wrappers/AuthProtectionWrapper';
import { MenuPermissionProvider } from '@/context/MenuPermissionContext';
import { NexoraAIProvider } from '@/context/NexoraAIContext';
import { GuidanceProvider } from '@/guidance/GuidanceContext';
import GuidanceOutlet from '@/guidance/components/GuidanceOutlet';
import dynamic from 'next/dynamic';
import { Suspense } from 'react';
import { Container } from 'react-bootstrap';

// Client-only: the panel reads localStorage on mount, and rendering it on
// the server would make the first paint disagree with the first hydration.
const NexoraAIPanel = dynamic(() => import('@/components/nexora-ai/NexoraAIPanel'), { ssr: false });

const AdminLayout = ({
  children
}) => {
  return <MenuPermissionProvider>
    <AuthProtectionWrapper>
      {/* Wraps the whole layout because the trigger is in the topbar and the
          panel is a sibling of the page content -- and because state kept here
          survives navigation, so an answer in flight is not lost to a click on
          the menu. */}
      <NexoraAIProvider>
        {/* Page guides: the button is in each PageTitle, the panel and tour are
            siblings of the page -- so, like Nexora AI, the state sits above both. */}
        <GuidanceProvider>
        <div className="wrapper">
          <Suspense>
            <TopNavigationBar />
          </Suspense>
          <VerticalNavigationBar />
          <div className="page-content">
            <Container fluid>
              <Suspense fallback={null}>
                {children}
              </Suspense>
            </Container>
            <Footer />
          </div>
          <NexoraAIPanel />
          <GuidanceOutlet />
        </div>
        </GuidanceProvider>
      </NexoraAIProvider>
    </AuthProtectionWrapper>
  </MenuPermissionProvider>;
};
export default AdminLayout;