"""Offline tests of the test framework itself (no staging, no browser).

If `core/` is wrong, every result is wrong, so its pure logic is tested here.
Run: python -m pytest framework_tests
"""

from __future__ import annotations

import re
from unittest.mock import MagicMock

import pytest

from core import cleanup, employee_data
from core.config import assert_safe_target
from core.entities import ENTITIES, PREFIX, tag
from core.parity import ParityLog
from core.profiles import DEFAULT_NEW_URL, DEFAULT_OLD_URL, resolve_profiles
from core.verdicts import AdvisoryLog
from core.waits import poll


@pytest.fixture(autouse=True)
def _clean_env(monkeypatch):
    for name in ("FLOW_FE", "FLOW_FRONTEND_URL", "FLOW_FE_OLD_URL", "FLOW_FE_NEW_URL"):
        monkeypatch.delenv(name, raising=False)


class TestProfiles:
    def test_old_uses_default_url(self):
        assert [(p.key, p.url) for p in resolve_profiles("old")] == [("old", DEFAULT_OLD_URL)]

    def test_both_returns_old_then_new(self):
        assert [p.key for p in resolve_profiles("both")] == ["old", "new"]

    def test_trailing_slash_is_removed(self):
        assert resolve_profiles("new", new_url="http://x:1/")[0].url == "http://x:1"

    def test_unknown_value_is_refused(self):
        with pytest.raises(ValueError):
            resolve_profiles("blue")

    def test_single_url_becomes_target(self, monkeypatch):
        monkeypatch.setenv("FLOW_FRONTEND_URL", "http://t:9/")
        assert [(p.key, p.url) for p in resolve_profiles()] == [("target", "http://t:9")]

    def test_environment_selects_frontend(self, monkeypatch):
        monkeypatch.setenv("FLOW_FE", "OLD")
        assert resolve_profiles()[0].key == "old"

    def test_nothing_set_defaults_to_new(self):
        assert [(p.key, p.url) for p in resolve_profiles()] == [("new", DEFAULT_NEW_URL)]


class TestParity:
    def test_equal_values_are_no_difference(self):
        log = ParityLog()
        log.observe("s", "old", "k", "a")
        log.observe("s", "new", "k", "a")
        assert log.compared == 1 and log.diffs() == []

    def test_different_values_are_reported(self):
        log = ParityLog()
        log.observe("s", "old", "k", "a")
        log.observe("s", "new", "k", "b")
        (diff,) = log.diffs()
        assert (diff.scenario, diff.key, diff.old, diff.new) == ("s", "k", "a", "b")

    def test_one_side_only_is_not_compared(self):
        log = ParityLog()
        log.observe("s", "old", "k", "a")
        assert log.compared == 0 and log.diffs() == []


class TestAdvisories:
    def test_duplicates_are_listed_once(self):
        log = AdvisoryLog()
        log.add("A1", "message")
        log.add("A1", "message")
        log.add("A1", "message", where="old")
        assert len(log.items) == 2

    def test_items_is_a_copy(self):
        log = AdvisoryLog()
        log.add("A1", "m")
        log.items.clear()
        assert len(log.items) == 1


class TestPoll:
    def test_returns_when_condition_is_met(self):
        calls = iter([False, False, True])
        poll(lambda: next(calls), timeout=5, what="x", every=0.01)

    def test_times_out_with_a_clear_message(self):
        with pytest.raises(AssertionError, match="Waited 0s for the job"):
            poll(lambda: False, timeout=0, what="the job", every=0.01)


class TestTestData:
    def test_digits_has_requested_length(self):
        assert re.fullmatch(r"\d{12}", employee_data.digits(12))

    def test_phone_is_a_local_mobile_number(self):
        assert re.fullmatch(r"017\d{8}", employee_data.phone())

    def test_tag_is_short_hex_and_varies(self):
        assert re.fullmatch(r"[0-9A-F]{6}", tag())
        assert len({tag() for _ in range(20)}) > 1

    @pytest.mark.parametrize("builder", [employee_data.personal, employee_data.contact,
                                         employee_data.bank, employee_data.emergency])
    def test_section_bodies_name_the_employee(self, builder):
        assert builder("EMP1")["employee_id"] == "EMP1"

    def test_section_urls(self):
        section = employee_data.SECTIONS["personal"]
        assert section.url("update", 5).endswith("/personal-information/5/update/")
        assert section.url("create").endswith("/personal-information/create/")


class TestEntities:
    @pytest.mark.parametrize("key", [k for k, e in ENTITIES.items() if e.name_field])
    def test_created_names_carry_the_cleanup_prefix(self, key):
        """Cleanup only removes records named SQAFlow_..., so every factory must use that prefix."""
        entity = ENTITIES[key]
        try:
            body = entity.payload(MagicMock(), tag())
        except Exception:
            pytest.skip("payload needs live parent records")
        value = body.get(entity.name_field)
        assert isinstance(value, str) and value.startswith(PREFIX), f"{key}: {value!r}"

    def test_cleanup_order_lists_only_known_entities(self):
        assert set(cleanup.ORDER) <= set(ENTITIES)


class TestCleanupOwnership:
    COMPANY = {"name": "Other Co"}

    def test_prefixed_record_is_ours(self):
        key = "industry"
        field = ENTITIES[key].name_field
        assert cleanup._is_ours(key, {"id": 1, field: f"{PREFIX}x"}, self.COMPANY, set())

    def test_unprefixed_record_is_never_touched(self):
        key = "industry"
        field = ENTITIES[key].name_field
        assert not cleanup._is_ours(key, {"id": 1, field: "Real Industry"}, self.COMPANY, set())

    def test_journaled_record_is_ours_even_without_a_name(self):
        entity = ENTITIES["employee_id_settings"]
        assert cleanup._is_ours("employee_id_settings", {"id": 7}, self.COMPANY, {(entity.path, 7)})

    def test_nameless_record_in_real_company_is_not_ours(self):
        assert not cleanup._is_ours("employee_id_settings", {"id": 7}, self.COMPANY, set())

    def test_journal_is_read_per_backend(self, tmp_path, monkeypatch):
        journal = tmp_path / "j.txt"
        journal.write_text("http://a company-group 1\nhttp://b company-group 2\n", encoding="utf-8")
        monkeypatch.setattr(cleanup, "JOURNAL", journal)

        class Api:
            base_url = "http://a"

        assert cleanup._journaled(Api()) == {("company-group", 1)}


class TestSafeTarget:
    @pytest.mark.parametrize("url", ["http://localhost:8000", "http://127.0.0.1:8000",
                                     "https://staging-hrm-api.tclinformatix.com", "https://hrm-dev.example.com"])
    def test_staging_and_local_are_allowed(self, url):
        assert_safe_target(url, environ={})

    @pytest.mark.parametrize("url", ["https://hrm-api.tclinformatix.com", "https://api.example.com",
                                     "https://latest-prod.example.com", "https://contest.com"])
    def test_anything_else_is_refused(self, url):
        with pytest.raises(RuntimeError, match="Refusing to run"):
            assert_safe_target(url, environ={})

    def test_override_for_a_throwaway_host(self):
        assert_safe_target("https://api.example.com", environ={"FLOW_ALLOW_ANY_HOST": "1"})


class TestCompanyPool:
    """Companies cannot be deleted, so the factory must reuse archived ones instead of adding new ones."""

    class FakeApi:
        base_url = "http://localhost"

        def __init__(self, companies):
            self.companies, self.patched, self.posted = companies, [], []

        def get(self, url, params=None):
            body = {"results": self.companies, "total_pages": 1}
            return type("R", (), {"status_code": 200, "json": lambda s: body, "text": "x"})()

        def patch(self, url, json_body=None):
            self.patched.append((url, json_body))
            return type("R", (), {"status_code": 200, "text": "x", "json": lambda s: {"id": int(url.split("/")[-3]), **json_body}})()

        def post(self, url, json_body=None):
            self.posted.append(url)
            return type("R", (), {"status_code": 201, "text": "x", "json": lambda s: {"id": 999}})()

    def make(self, companies):
        from core.entities import Factory
        api = self.FakeApi(companies)
        return Factory(api), api

    def test_an_archived_company_is_reused_and_nothing_is_created(self):
        factory, api = self.make([{"id": 5, "name": "SQAFlow_Company AAA", "status": "INACTIVE"}])
        record = factory.create("company")
        assert record["id"] == 5 and api.posted == []
        assert api.patched[0][1]["status"] == "ACTIVE"

    def test_active_and_other_companies_are_never_reused(self):
        factory, api = self.make([{"id": 1, "name": "SQAFlow_Company BBB", "status": "ACTIVE"},
                                  {"id": 2, "name": "Real Company", "status": "INACTIVE"},
                                  {"id": 3, "name": "SQAFlow_Fixture Co A", "status": "INACTIVE"}])
        assert factory.recycle_company({"name": "SQAFlow_Company NEW"}) is None
        assert api.patched == []

    def test_oldest_archived_company_is_used_first(self):
        factory, api = self.make([{"id": 9, "name": "SQAFlow_Company Z", "status": "INACTIVE"},
                                  {"id": 4, "name": "SQAFlow_Company Y", "status": "INACTIVE"}])
        assert factory.create("company")["id"] == 4

    def test_a_new_company_is_created_only_when_none_can_be_reused(self):
        factory, api = self.make([])
        assert factory.create("company")["id"] == 999 and len(api.posted) == 1
