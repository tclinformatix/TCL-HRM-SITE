"""
New architecture frontend (`TCL-HRM-SITE-TEST`): sidebar opens the module, the
top bar holds its sub-pages (with an overflow menu when they do not all fit).

NOT YET RUN against a live new frontend: staging serves the old one.
"""

from .base import FrontendApp


class NewFrontendApp(FrontendApp):
    def open_from_menu(self, group: str, path: str) -> None:
        self.page.locator(".main-nav").get_by_text(group, exact=True).click()
        subnav = self.page.locator('nav[aria-label$="sub-navigation"]')
        subnav.wait_for()
        link = subnav.locator(f'a[href="{path}"]')
        if not link.is_visible():
            subnav.locator('button[aria-haspopup="menu"]').click()
            link = self.page.locator(f'[role="menu"] a[href="{path}"]')
        link.click()
