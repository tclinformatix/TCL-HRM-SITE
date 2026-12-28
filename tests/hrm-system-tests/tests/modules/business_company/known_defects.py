"""Product defects found by these tests. Each is a strict xfail: the run stays green while it exists and
turns red (XPASS) on the day it is fixed, which is the cue to delete the entry."""

ROW_DETAILS = {
    "employee_id_settings": "Known defect: the details request company-employee-id-settings/utils/ never answers "
                            "(pending > 30 s) on staging.",
}
CREATE_ON_NEW = {
    "company_group": "Known defect: the new screen sends an empty founded_date, which the backend rejects, "
                     "so a group cannot be created without that optional date.",
}
FORM_LENGTH = {
    "company_location": "Known defect: the form accepts 50 characters for short_name, the backend stores 10.",
    "company_department_type": "Known defect: the form accepts 100 characters for department_type, the backend stores 50.",
}
