"""Old stable frontend (`nexora-hrm-frontend/TCL-HRM-SITE`): the sidebar picks a module, the top bar its page."""

import re

from playwright.sync_api import expect

from .base import FrontendApp


class OldFrontendApp(FrontendApp):
    def open_from_menu(self, group: str, path: str) -> None:
        self.page.locator(".main-nav").get_by_text(group, exact=True).click()
        bar = self.page.get_by_role("banner")
        expect(bar.get_by_role("navigation", name=f"{group} sub-navigation")).to_be_visible()  # the bar has changed over
        link = bar.locator(f'a[href="{path}"], a[href^="{path}?"]').first
        if not link.count() or not link.is_visible():  # the tabs that do not fit sit behind "+N"
            bar.get_by_role("button", name=re.compile("sub-menus")).first.click()
            link = self.page.locator(f'a[href="{path}"]:visible, a[href^="{path}?"]:visible').first
        link.click()
