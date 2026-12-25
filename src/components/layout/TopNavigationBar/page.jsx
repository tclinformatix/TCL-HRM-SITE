import IconifyIcon from '@/components/wrappers/IconifyIcon';
import LeftSideBarToggle from './components/LeftSideBarToggle';
import TopbarSubMenuNav from './components/TopbarSubMenuNav';
import ProfileDropdown from './components/ProfileDropdown';
import Notifications from './components/Notifications';
import ThemeModeToggle from './components/ThemeModeToggle';
import PageSearch from './components/PageSearch';
import NexoraAIButton from '@/components/nexora-ai/NexoraAIButton';
import GuideButton from '@/guidance/components/GuideButton';
import Link from 'next/link';
import { Container } from 'react-bootstrap';

const SettingsLink = () => {
  return (
    <div className="topbar-item d-none d-md-flex">
      <Link href="/settings" className="topbar-button" title="Settings">
        <IconifyIcon icon="ri:settings-4-line" className="fs-24" />
      </Link>
    </div>
  );
};

const page = () => {
  return (
    <header>
      <div className="topbar">
        <Container fluid>
          <div className="navbar-header">
            <div className="d-flex align-items-center gap-2 min-w-0 flex-grow-1 me-2">
              <LeftSideBarToggle />
              <TopbarSubMenuNav />
            </div>
            <div className="d-flex align-items-center gap-1 flex-shrink-0">
              <GuideButton />
              <PageSearch />
              <NexoraAIButton />
              <ThemeModeToggle />
              <Notifications />
              <SettingsLink />
              <ProfileDropdown />
            </div>
          </div>
        </Container>
      </div>
    </header>
  );
};

export default page;