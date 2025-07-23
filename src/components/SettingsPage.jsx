'use client';

import { Button, Card, Col, Container, Row } from 'react-bootstrap';
import { useLayoutContext } from '@/context/useLayoutContext';
import { toSentenceCase } from '@/utils/change-casing';
import IconifyIcon from '@/components/wrappers/IconifyIcon';

const ColorScheme = () => {
    const { theme, changeTheme } = useLayoutContext();
    const modes = ['light', 'dark'];

    return (
        <Card className="h-100">
            <Card.Header className="d-flex align-items-center">
                <IconifyIcon icon="ri:palette-line" className="me-2 fs-18" />
                <h5 className="mb-0 font-16 fw-semibold">Color Scheme</h5>
            </Card.Header>
            <Card.Body>
                <Row>
                    {modes.map((mode, idx) => (
                        <Col sm={6} key={mode + idx}>
                            <div className="form-check mb-3">
                                <input
                                    className="form-check-input"
                                    type="radio"
                                    name="data-bs-theme"
                                    id={`layout-color-${mode}`}
                                    onChange={() => changeTheme(mode)}
                                    checked={theme === mode}
                                />
                                <label className="form-check-label d-flex align-items-center" htmlFor={`layout-color-${mode}`}>
                                    <IconifyIcon
                                        icon={mode === 'dark' ? 'ri:moon-line' : 'ri:sun-line'}
                                        className="me-2"
                                    />
                                    {toSentenceCase(mode)} Mode
                                </label>
                            </div>
                        </Col>
                    ))}
                </Row>
            </Card.Body>
        </Card>
    );
};

const TopbarTheme = () => {
    const { topbarTheme, changeTopbarTheme } = useLayoutContext();
    const modes = ['light', 'dark'];

    return (
        <Card className="h-100">
            <Card.Header className="d-flex align-items-center">
                <IconifyIcon icon="ri:navigation-line" className="me-2 fs-18" />
                <h5 className="mb-0 font-16 fw-semibold">Topbar Color</h5>
            </Card.Header>
            <Card.Body>
                <Row>
                    {modes.map((mode, idx) => (
                        <Col sm={6} key={idx + mode}>
                            <div className="form-check mb-3">
                                <input
                                    className="form-check-input"
                                    type="radio"
                                    name="data-topbar-color"
                                    id={`topbar-color-${mode}`}
                                    onChange={() => changeTopbarTheme(mode)}
                                    checked={topbarTheme === mode}
                                />
                                <label className="form-check-label" htmlFor={`topbar-color-${mode}`}>
                                    {toSentenceCase(mode)}
                                </label>
                            </div>
                        </Col>
                    ))}
                </Row>
            </Card.Body>
        </Card>
    );
};

const MenuTheme = () => {
    const {
        menu: { theme },
        changeMenu: { theme: changeMenuTheme }
    } = useLayoutContext();
    const modes = ['light', 'dark'];

    return (
        <Card className="h-100">
            <Card.Header className="d-flex align-items-center">
                <IconifyIcon icon="ri:menu-line" className="me-2 fs-18" />
                <h5 className="mb-0 font-16 fw-semibold">Menu Color</h5>
            </Card.Header>
            <Card.Body>
                <Row>
                    {modes.map((mode, idx) => (
                        <Col sm={6} key={idx + mode + idx}>
                            <div className="form-check mb-3">
                                <input
                                    className="form-check-input"
                                    type="radio"
                                    name="data-menu-color"
                                    id={`leftbar-color-${mode}`}
                                    onChange={() => changeMenuTheme(mode)}
                                    checked={theme === mode}
                                />
                                <label className="form-check-label" htmlFor={`leftbar-color-${mode}`}>
                                    {toSentenceCase(mode)}
                                </label>
                            </div>
                        </Col>
                    ))}
                </Row>
            </Card.Body>
        </Card>
    );
};

const SidebarSize = () => {
    const {
        menu: { size: menuSize },
        changeMenu: { size: changeMenuSize }
    } = useLayoutContext();

    const sizes = [
        { name: 'Default', size: 'default', icon: 'ri:layout-left-line' },
        { name: 'Condensed', size: 'condensed', icon: 'ri:layout-left-2-line' },
        { name: 'Hidden', size: 'hidden', icon: 'ri:layout-line' },
        { name: 'Small Hover Active', size: 'sm-hover-active', icon: 'ri:layout-3-line' },
        { name: 'Small Hover', size: 'sm-hover', icon: 'ri:layout-4-line' }
    ];

    return (
        <Card className="h-100">
            <Card.Header className="d-flex align-items-center">
                <IconifyIcon icon="ri:sidebar-unfold-line" className="me-2 fs-18" />
                <h5 className="mb-0 font-16 fw-semibold">Sidebar Size</h5>
            </Card.Header>
            <Card.Body>
                <Row>
                    {sizes.map((size, idx) => (
                        <Col lg={6} key={size.size + idx}>
                            <div className="form-check mb-3">
                                <input
                                    className="form-check-input"
                                    type="radio"
                                    name="data-menu-size"
                                    id={`leftbar-size-${size.size}`}
                                    onChange={() => changeMenuSize(size.size)}
                                    checked={menuSize === size.size}
                                />
                                <label className="form-check-label d-flex align-items-center" htmlFor={`leftbar-size-${size.size}`}>
                                    <IconifyIcon icon={size.icon} className="me-2" />
                                    {size.name}
                                </label>
                            </div>
                        </Col>
                    ))}
                </Row>
            </Card.Body>
        </Card>
    );
};

const SettingsPage = () => {
    const { resetSettings, theme } = useLayoutContext();

    return (
        <Container fluid>
            <div className="py-3">
                {/* Page Header */}
                <div className="d-flex align-items-center justify-content-between mb-4">
                    <div>
                        <h1 className="h3 mb-1">
                            <IconifyIcon icon="ri:settings-4-line" className="me-2" />
                            Settings
                        </h1>
                        <p className="text-muted mb-0">Customize your application appearance and behavior</p>
                    </div>
                    <Button
                        variant="outline-danger"
                        onClick={resetSettings}
                        className="d-flex align-items-center"
                    >
                        <IconifyIcon icon="ri:refresh-line" className="me-2" />
                        Reset to Default
                    </Button>
                </div>

                {/* Settings Grid */}
                <Row className="g-4">
                    {/* Color Scheme */}
                    <Col xl={6}>
                        <ColorScheme />
                    </Col>

                    {/* Sidebar Size */}
                    <Col xl={6}>
                        <SidebarSize />
                    </Col>

                    {/* Topbar Theme - Only show in light mode */}
                    {theme === 'light' && (
                        <Col xl={6}>
                            <TopbarTheme />
                        </Col>
                    )}

                    {/* Menu Theme - Only show in light mode */}
                    {theme === 'light' && (
                        <Col xl={6}>
                            <MenuTheme />
                        </Col>
                    )}
                </Row>

                {/* Additional Settings Section */}
                <Row className="mt-4">
                    <Col>
                        <Card>
                            <Card.Header>
                                <h5 className="mb-0 font-16 fw-semibold">
                                    <IconifyIcon icon="ri:information-line" className="me-2" />
                                    About
                                </h5>
                            </Card.Header>
                            <Card.Body>
                                <p className="text-muted mb-2">
                                    These settings will be saved in your browser&apos;s local storage and will persist across sessions.
                                </p>
                                <p className="text-muted mb-0">
                                    Note: Some theme options are only available in light mode.
                                </p>
                            </Card.Body>
                        </Card>
                    </Col>
                </Row>
            </div>
        </Container>
    );
};

export default SettingsPage;