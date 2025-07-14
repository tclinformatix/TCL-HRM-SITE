import IconifyIcon from '@/components/wrappers/IconifyIcon';
import LeftSideBarToggle from './components/LeftSideBarToggle';
import ProfileDropdown from './components/ProfileDropdown';
import Notifications from './components/Notifications';
import ThemeModeToggle from './components/ThemeModeToggle';
import MaximizeScreen from './components/MaximizeScreen';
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
            <div className="d-flex align-items-center gap-2">
              <LeftSideBarToggle />
              {/* <form className="app-search d-none d-md-block me-auto">
                <div className="position-relative">
                  <input
                    type="search"
                    className="form-control border-0"
                    placeholder="Search..."
                    autoComplete="off"
                  />
                  <IconifyIcon icon="ri:search-line" className="search-widget-icon" />
                </div>
              </form> */}
            </div>
            <div className="d-flex align-items-center gap-1">
              <ThemeModeToggle />
              {/* <MaximizeScreen /> */}
              {/* <Notifications /> */}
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