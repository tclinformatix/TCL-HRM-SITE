import { ADD_EMPLOYEE_DEFAULT_VALUES, isValidPhoneNumber } from '../schemas/addEmployeeSchema';

export const MANDATORY_STEPS = [
  'basic',
  'personal',
  'contact',
  'education',
  'nationality',
  'salary_structure',
  'work_schedule',
];

export const STEP_FIELDS = {
  basic: [
    'employee_company',
    'employee_appointment_location',
    'employee_working_location',
    'employee_salary_location',
    'employee_department',
    'employee_designation',
    'employee_id',
    'employee_status',
    'employee_resigned_date',
    'employee_termination_date',
    'employee_retired_date',
    'employee_inactive_date',
    'employee_first_name',
    'employee_middle_name',
    'employee_last_name',
    'employee_hiring_date',
    'employee_joining_date',
  ],
  personal: [
    'employee_gender',
    'employee_fathers_name',
    'employee_mothers_name',
    'employee_marital_status',
    'employee_spouse_name',
    'employee_blood_group',
    'employee_date_of_birth',
    'employee_religion',
  ],
  contact: [
    'employee_personal_contact_no',
    'employee_alternative_contact_no',
    'employee_office_contact_no',
    'employee_personal_email',
    'employee_office_email',
    'employee_present_address',
    'employee_permanent_address',
  ],
  education: [
    'employee_highest_achieved_degree',
    'employee_highest_achieving_institution_name',
  ],
  nationality: [
    'employee_nationality',
    'employee_national_id',
    'employee_passport_number',
    'employe_ssn',
    'employee_birth_certificate_number',
  ],
  salary_structure: [
    'salary_structure',
    'salary_effective_from',
    'salary_effective_to',
    'custom_base_salary',
    'custom_hourly_rate',
    'salary_remarks',
  ],
  work_schedule: [
    'employee_workshift',
    'schedule_effective_from',
    'schedule_effective_to',
    'schedule_is_current',
  ],
  work_experience: [
    'employee_previous_organization_name',
    'employee_previous_organization_designation',
    'employee_previous_organization_joining_date',
    'employee_previous_organization_leaving_date',
  ],
  bank: [
    'bank_name',
    'branch_name',
    'account_number',
    'account_type',
    'account_holder_name',
    'bank_address',
  ],
  medical: [
    'asthma_history',
    'diabetes_history',
    'heart_disease_history',
    'epilepsy_history',
    'kidney_disease_history',
    'blood_pressure_history',
    'allergy_history',
  ],
  police_case: ['police_case_history', 'police_case_description'],
};

/** The API starts its error with the name of the section that needs correcting. */
const SECTION_STEPS = {
  'Basic Information': 'basic',
  'Personal Information': 'personal',
  'Contact Information': 'contact',
  'Emergency Contact': 'contact',
  'Educational Information': 'education',
  'Work Experience': 'work_experience',
  'Nationality Information': 'nationality',
  'Medical History': 'medical',
  'Police Case Information': 'police_case',
  'Bank Information': 'bank',
  'Work Schedule': 'work_schedule',
  'Salary Structure': 'salary_structure',
};

/** The wizard step an API error is about, or null. */
export const stepOfError = (message = '') =>
  SECTION_STEPS[String(message).split(':')[0].trim()] || null;

/** The API's form names that the wizard keeps under another name. */
const REQUEST_FIELD_ALIASES = {
  workshift: 'employee_workshift',
  effective_from: 'salary_effective_from',
  effective_to: 'salary_effective_to',
};

const ID_FIELDS = new Set([
  'employee_company',
  'employee_appointment_location',
  'employee_working_location',
  'employee_salary_location',
  'employee_department',
  'employee_designation',
  'salary_structure',
  'employee_workshift',
]);

/** Wizard values and emergency contacts of a rejected request, to edit and resubmit it. */
export const wizardValuesFromRequest = (request) => {
  const { emergency_contacts: contacts = [], ...form } = request?.form || {};
  const values = { ...ADD_EMPLOYEE_DEFAULT_VALUES };
  Object.entries(form).forEach(([name, value]) => {
    const field = REQUEST_FIELD_ALIASES[name] || name;
    if (!(field in values) || value === null || value === undefined) return;
    values[field] = ID_FIELDS.has(field) ? String(value) : value;
  });
  return {
    values,
    emergencyContacts: contacts.map((contact, index) => ({
      employee_emergency_contact_address: '',
      ...contact,
      id: `saved-${index}`,
    })),
  };
};

/** {field: {value, label}} for the saved dropdown choices of a request. */
export const savedOptionLabels = (request) => {
  const labels = {};
  const form = request?.form || {};
  (request?.changes || []).forEach((change) =>
    change.fields.forEach((field) => {
      if (ID_FIELDS.has(field.name) && form[field.name] && field.new) {
        labels[field.name] = { value: String(form[field.name]), label: field.new };
      }
    })
  );
  return labels;
};

/** The loaded options, plus any saved choice that is not among them. */
export const withSavedOption = (options, savedLabels, fields) => {
  const list = options || [];
  const missing = fields
    .map((field) => savedLabels?.[field])
    .filter(
      (saved, index, all) =>
        saved &&
        all.findIndex((other) => other?.value === saved.value) === index &&
        !list.some((option) => String(option.value) === saved.value)
    );
  return missing.length ? [...missing, ...list] : list;
};

const FIELD_LABELS = {
  employee_id: 'Employee ID',
  employee_first_name: 'First Name',
  employee_middle_name: 'Middle Name',
  employee_last_name: 'Last Name',
  employee_company: 'Company',
  employee_appointment_location: 'Appointment Location',
  employee_working_location: 'Working Location',
  employee_salary_location: 'Salary Location',
  employee_department: 'Department',
  employee_designation: 'Designation',
  employee_status: 'Employment Status',
  employee_hiring_date: 'Hiring Date',
  employee_joining_date: 'Joining Date',
  employee_resigned_date: 'Resignation Date',
  employee_termination_date: 'Termination Date',
  employee_retired_date: 'Retired Date',
  employee_inactive_date: 'Inactive Date',
  employee_gender: 'Gender',
  employee_fathers_name: "Father's Name",
  employee_mothers_name: "Mother's Name",
  employee_marital_status: 'Marital Status',
  employee_date_of_birth: 'Date of Birth',
  employee_personal_contact_no: 'Personal Contact Number',
  employee_alternative_contact_no: 'Alternative Contact Number',
  employee_office_contact_no: 'Office Contact Number',
  employee_personal_email: 'Personal Email',
  employee_present_address: 'Present Address',
  employee_permanent_address: 'Permanent Address',
  employee_highest_achieved_degree: 'Highest Achieved Degree',
  employee_highest_achieving_institution_name: 'Institution Name',
  employee_nationality: 'Nationality',
  bank_name: 'Bank Name',
  branch_name: 'Branch Name',
  account_number: 'Account Number',
  account_holder_name: 'Account Holder Name',
  salary_structure: 'Salary Structure',
  salary_effective_from: 'Salary Effective Date',
  employee_workshift: 'Work Shift',
  schedule_effective_from: 'Schedule Effective Date',
};

const missingMessage = (fields) =>
  `Please fill in required fields: ${fields
    .map((f) => FIELD_LABELS[f] || f.replace(/_/g, ' '))
    .join(', ')}`;

export const formatWizardDate = (dateValue) => {
  if (!dateValue || dateValue === '' || dateValue === 'Invalid Date') return null;
  if (typeof dateValue === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(dateValue)) {
    return dateValue;
  }
  const d = new Date(dateValue);
  if (Number.isNaN(d.getTime())) return null;
  const yyyy = d.getFullYear();
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  const dd = String(d.getDate()).padStart(2, '0');
  return `${yyyy}-${mm}-${dd}`;
};

/**
 * Shared optional-step completion check for Sidebar & ProgressCard.
 */
export const isOptionalStepFilled = (key, data) => {
  if (!data) return false;
  if (key === 'work_experience') {
    return Boolean(
      data.employee_previous_organization_name ||
        data.employee_previous_organization_designation ||
        data.employee_previous_organization_joining_date ||
        data.employee_previous_organization_leaving_date
    );
  }
  if (key === 'medical') {
    return Boolean(
      data.asthma_history ||
        data.diabetes_history ||
        data.heart_disease_history ||
        data.epilepsy_history ||
        data.kidney_disease_history ||
        data.blood_pressure_history ||
        (typeof data.allergy_history === 'string' && data.allergy_history.trim() !== '')
    );
  }
  if (key === 'police_case') {
    return Boolean(
      data.police_case_history ||
        (typeof data.police_case_description === 'string' &&
          data.police_case_description.trim() !== '')
    );
  }
  if (key === 'bank') {
    return Boolean(
      (data.account_number && String(data.account_number).trim() !== '') ||
        (data.bank_name && String(data.bank_name).trim() !== '') ||
        (data.branch_name && String(data.branch_name).trim() !== '') ||
        (data.account_holder_name && String(data.account_holder_name).trim() !== '') ||
        (data.bank_address && String(data.bank_address).trim() !== '')
    );
  }
  return false;
};

/**
 * Computes per-step completion booleans and error banners for all 11 wizard steps.
 */
export const validateWizardSteps = (
  formData = {},
  { selectedFiles = {}, emergencyContacts = [] } = {}
) => {
  const errors = {};
  const completed = {};

  // 1. Basic
  const basicRequired = [
    'employee_id',
    'employee_first_name',
    'employee_status',
    'employee_company',
    'employee_appointment_location',
    'employee_working_location',
    'employee_department',
    'employee_designation',
    'employee_hiring_date',
    'employee_joining_date',
  ];
  const exitDateByStatus = {
    Resigned: 'employee_resigned_date',
    Terminated: 'employee_termination_date',
    Retired: 'employee_retired_date',
    Inactive: 'employee_inactive_date',
  };
  if (exitDateByStatus[formData.employee_status]) {
    basicRequired.push(exitDateByStatus[formData.employee_status]);
  }
  const basicMissing = basicRequired.filter((f) => !formData[f] || formData[f] === '');
  if (basicMissing.length > 0) {
    errors.basic = missingMessage(basicMissing);
    completed.basic = false;
  } else if (
    formData.employee_hiring_date &&
    formData.employee_joining_date &&
    new Date(formData.employee_joining_date) < new Date(formData.employee_hiring_date)
  ) {
    errors.basic = 'Joining date cannot be earlier than hiring date';
    completed.basic = false;
  } else {
    completed.basic = true;
  }

  // 2. Personal
  const personalRequired = [
    'employee_gender',
    'employee_fathers_name',
    'employee_mothers_name',
    'employee_marital_status',
    'employee_date_of_birth',
  ];
  const personalMissing = personalRequired.filter((f) => !formData[f] || formData[f] === '');
  if (personalMissing.length > 0) {
    errors.personal = missingMessage(personalMissing);
    completed.personal = false;
  } else if (formData.employee_date_of_birth) {
    const dob = new Date(formData.employee_date_of_birth);
    const now = new Date();
    const minAgeDate = new Date(now.getFullYear() - 18, now.getMonth(), now.getDate());
    if (dob > now) {
      errors.personal = 'Date of birth cannot be in the future';
      completed.personal = false;
    } else if (dob > minAgeDate) {
      errors.personal = 'Employee must be at least 18 years old';
      completed.personal = false;
    } else {
      completed.personal = true;
    }
  } else {
    completed.personal = true;
  }

  // 3. Contact
  const contactRequired = [
    'employee_personal_contact_no',
    'employee_personal_email',
    'employee_present_address',
    'employee_permanent_address',
  ];
  const contactMissing = contactRequired.filter((f) => !formData[f] || formData[f] === '');
  const phoneDigits = [
    formData.employee_personal_contact_no,
    formData.employee_alternative_contact_no,
    formData.employee_office_contact_no,
  ]
    .map((p) => (p ? String(p).trim() : ''))
    .filter(Boolean)
    .map((p) => p.replace(/\D/g, ''));

  if (contactMissing.length > 0) {
    errors.contact = missingMessage(contactMissing);
    completed.contact = false;
  } else if (!isValidPhoneNumber(formData.employee_personal_contact_no)) {
    errors.contact = 'Personal contact must be a valid phone number (6-20 digits)';
    completed.contact = false;
  } else if (
    formData.employee_alternative_contact_no &&
    !isValidPhoneNumber(formData.employee_alternative_contact_no)
  ) {
    errors.contact = 'Alternative contact must be a valid phone number (6-20 digits)';
    completed.contact = false;
  } else if (
    formData.employee_office_contact_no &&
    !isValidPhoneNumber(formData.employee_office_contact_no)
  ) {
    errors.contact = 'Office contact must be a valid phone number (6-20 digits)';
    completed.contact = false;
  } else if (new Set(phoneDigits).size !== phoneDigits.length) {
    errors.contact =
      'Personal, alternative, and office contact numbers must be distinct from each other';
    completed.contact = false;
  } else if (!emergencyContacts || emergencyContacts.length === 0) {
    errors.contact = 'At least one emergency contact is required';
    completed.contact = false;
  } else {
    let ecErr = null;
    for (let i = 0; i < emergencyContacts.length; i++) {
      const ec = emergencyContacts[i];
      if (!ec.employee_emergency_contact_name?.trim()) {
        ecErr = `Emergency Contact #${i + 1} Name is required`;
        break;
      }
      if (!ec.employee_emergency_contact_relationship) {
        ecErr = `Emergency Contact #${i + 1} Relationship is required`;
        break;
      }
      if (!ec.employee_emergency_contact_no?.trim()) {
        ecErr = `Emergency Contact #${i + 1} Contact Number is required`;
        break;
      }
      if (!isValidPhoneNumber(ec.employee_emergency_contact_no)) {
        ecErr = `Emergency Contact #${i + 1} must have a valid phone number (6-20 digits)`;
        break;
      }
    }
    if (ecErr) {
      errors.contact = ecErr;
      completed.contact = false;
    } else {
      completed.contact = true;
    }
  }

  // 4. Education
  const eduMissing = STEP_FIELDS.education.filter((f) => !formData[f] || formData[f] === '');
  if (eduMissing.length > 0) {
    errors.education = missingMessage(eduMissing);
    completed.education = false;
  } else {
    completed.education = true;
  }

  // 5. Work Experience (Optional)
  const hasWorkExp = Boolean(
    formData.employee_previous_organization_name ||
      formData.employee_previous_organization_designation ||
      formData.employee_previous_organization_joining_date ||
      formData.employee_previous_organization_leaving_date ||
      selectedFiles?.employee_previous_organization_experience_certificate
  );
  if (hasWorkExp) {
    if (!String(formData.employee_previous_organization_name || '').trim()) {
      errors.work_experience =
        'Previous organization name is required if any previous employment detail is provided';
      completed.work_experience = false;
    } else if (
      formData.employee_previous_organization_leaving_date &&
      !formData.employee_previous_organization_joining_date
    ) {
      errors.work_experience =
        'Previous job joining date is required if leaving date is provided';
      completed.work_experience = false;
    } else if (
      formData.employee_previous_organization_joining_date &&
      formData.employee_previous_organization_leaving_date &&
      new Date(formData.employee_previous_organization_leaving_date) <
        new Date(formData.employee_previous_organization_joining_date)
    ) {
      errors.work_experience = 'Previous job leaving date cannot be before joining date';
      completed.work_experience = false;
    } else if (
      formData.employee_previous_organization_joining_date &&
      new Date(formData.employee_previous_organization_joining_date) > new Date()
    ) {
      errors.work_experience = 'Previous job joining date cannot be in the future';
      completed.work_experience = false;
    } else if (
      formData.employee_previous_organization_leaving_date &&
      new Date(formData.employee_previous_organization_leaving_date) > new Date()
    ) {
      errors.work_experience = 'Previous job leaving date cannot be in the future';
      completed.work_experience = false;
    } else {
      completed.work_experience = true;
    }
  } else {
    completed.work_experience = true;
  }

  // 6. Nationality
  const hasIdentityDoc = Boolean(
    String(formData.employee_national_id || '').trim() ||
      String(formData.employee_passport_number || '').trim() ||
      String(formData.employe_ssn || '').trim() ||
      String(formData.employee_birth_certificate_number || '').trim()
  );
  if (!formData.employee_nationality) {
    errors.nationality = missingMessage(['employee_nationality']);
    completed.nationality = false;
  } else if (!hasIdentityDoc) {
    errors.nationality =
      'At least one identity document (National ID, Passport Number, SSN, or Birth Certificate Number) is required';
    completed.nationality = false;
  } else if (
    selectedFiles?.employee_national_id_scanned_copy &&
    !String(formData.employee_national_id || '').trim()
  ) {
    errors.nationality =
      'National ID Number is required when National ID scanned copy is uploaded';
    completed.nationality = false;
  } else if (
    selectedFiles?.employee_passport_scanned_copy &&
    !String(formData.employee_passport_number || '').trim()
  ) {
    errors.nationality =
      'Passport Number is required when Passport scanned copy is uploaded';
    completed.nationality = false;
  } else if (String(formData.employee_national_id || '').trim()) {
    const nid = String(formData.employee_national_id).trim();
    if (!/^\d+$/.test(nid)) {
      errors.nationality = 'National ID must contain digits only';
      completed.nationality = false;
    } else if (
      formData.employee_nationality === 'Bangladeshi' &&
      ![10, 13, 17].includes(nid.length)
    ) {
      errors.nationality = 'Bangladeshi National ID must be exactly 10, 13, or 17 digits';
      completed.nationality = false;
    } else {
      completed.nationality = true;
    }
  } else if (
    String(formData.employee_passport_number || '').trim() &&
    !/^[a-zA-Z0-9]{6,30}$/.test(String(formData.employee_passport_number).trim())
  ) {
    errors.nationality = 'Passport number must be 6-30 alphanumeric characters';
    completed.nationality = false;
  } else {
    completed.nationality = true;
  }

  // 7. Medical (Optional)
  if (
    formData.allergy_history &&
    String(formData.allergy_history).trim() !== '' &&
    String(formData.allergy_history).trim().length < 3
  ) {
    errors.medical = 'Allergy history must be at least 3 characters if provided';
    completed.medical = false;
  } else {
    completed.medical = true;
  }

  // 8. Police Case (Optional)
  if (formData.police_case_history) {
    if (
      !formData.police_case_description ||
      String(formData.police_case_description).trim().length < 10
    ) {
      errors.police_case =
        'Police case description is required and must be at least 10 characters when police case history is checked';
      completed.police_case = false;
    } else {
      completed.police_case = true;
    }
  } else {
    completed.police_case = true;
  }

  // 9. Bank Info (Optional)
  if (isOptionalStepFilled('bank', formData) || selectedFiles?.bank_document) {
    const bankMissing = ['bank_name', 'branch_name', 'account_number', 'account_holder_name'].filter(
      (f) => !String(formData[f] || '').trim()
    );
    if (bankMissing.length > 0) {
      errors.bank = missingMessage(bankMissing);
      completed.bank = false;
    } else {
      const acc = String(formData.account_number).trim();
      if (acc.length < 6 || acc.length > 50 || !/^\d+(-\d+)?$/.test(acc)) {
        errors.bank =
          'Account number must be between 6 and 50 characters and can only contain digits with at most one hyphen';
        completed.bank = false;
      } else {
        completed.bank = true;
      }
    }
  } else {
    completed.bank = true;
  }

  // 10. Salary Structure
  const salMissing = ['salary_structure', 'salary_effective_from'].filter(
    (f) => !formData[f] || formData[f] === ''
  );
  if (salMissing.length > 0) {
    errors.salary_structure = missingMessage(salMissing);
    completed.salary_structure = false;
  } else if (
    formData.salary_effective_to &&
    new Date(formData.salary_effective_to) < new Date(formData.salary_effective_from)
  ) {
    errors.salary_structure = 'Salary effective to date cannot be earlier than effective from date';
    completed.salary_structure = false;
  } else if (formData.custom_base_salary && formData.custom_hourly_rate) {
    errors.salary_structure = 'Cannot provide both custom base salary and hourly rate';
    completed.salary_structure = false;
  } else if (formData.custom_base_salary && parseFloat(formData.custom_base_salary) < 0) {
    errors.salary_structure = 'Custom base salary must be greater than or equal to 0';
    completed.salary_structure = false;
  } else if (formData.custom_hourly_rate && parseFloat(formData.custom_hourly_rate) < 0) {
    errors.salary_structure = 'Custom hourly rate must be greater than or equal to 0';
    completed.salary_structure = false;
  } else {
    completed.salary_structure = true;
  }

  // 11. Work Schedule
  const schedMissing = ['employee_workshift', 'schedule_effective_from'].filter(
    (f) => !formData[f] || formData[f] === ''
  );
  if (schedMissing.length > 0) {
    errors.work_schedule = missingMessage(schedMissing);
    completed.work_schedule = false;
  } else if (
    formData.schedule_effective_to &&
    new Date(formData.schedule_effective_to) < new Date(formData.schedule_effective_from)
  ) {
    errors.work_schedule = 'Schedule effective to date cannot be earlier than effective from date';
    completed.work_schedule = false;
  } else if (formData.schedule_is_current && formData.schedule_effective_to) {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    if (new Date(formData.schedule_effective_to) < today) {
      errors.work_schedule = 'Schedule effective to date cannot be in the past for active schedule';
      completed.work_schedule = false;
    } else {
      completed.work_schedule = true;
    }
  } else {
    completed.work_schedule = true;
  }

  return { errors, completed };
};

const matchesScope = (fieldVal, targetId) => {
  if (!targetId) return true;
  if (!fieldVal || (Array.isArray(fieldVal) && fieldVal.length === 0)) return true;
  if (Array.isArray(fieldVal)) {
    return fieldVal.some(
      (item) => String(typeof item === 'object' ? item?.id : item) === String(targetId)
    );
  }
  return String(fieldVal) === String(targetId);
};

export const filterWorkShiftsByContext = (
  shifts,
  { companyId, locationId, departmentId } = {}
) => {
  if (!Array.isArray(shifts) || shifts.length === 0) return [];
  const companyShifts = companyId
    ? shifts.filter((shift) => matchesScope(shift?.company, companyId))
    : shifts;
  if (companyShifts.length === 0) return shifts;

  const specific = companyShifts.filter(
    (shift) =>
      matchesScope(shift?.location, locationId) &&
      matchesScope(shift?.department, departmentId)
  );
  return specific.length > 0 ? specific : companyShifts;
};

/**
 * Serializes all 11 steps, files, and emergency contacts into FormData for `/create-employee/`.
 */
export const buildOnboardingFormData = (
  data,
  { selectedPhoto = null, selectedFiles = {}, emergencyContacts = [] } = {}
) => {
  const formData = new FormData();

  const appendIfPresent = (key, val) => {
    if (val !== undefined && val !== null && val !== '') {
      formData.append(key, val);
    }
  };

  // Step 1: Basic
  [
    'employee_id',
    'employee_first_name',
    'employee_middle_name',
    'employee_last_name',
    'employee_company',
    'employee_department',
    'employee_designation',
    'employee_appointment_location',
    'employee_working_location',
    'employee_salary_location',
    'employee_status',
  ].forEach((k) => appendIfPresent(k, data[k]));

  [
    'employee_hiring_date',
    'employee_joining_date',
    'employee_termination_date',
    'employee_resigned_date',
    'employee_retired_date',
    'employee_inactive_date',
  ].forEach((k) => appendIfPresent(k, formatWizardDate(data[k])));

  if (selectedPhoto) {
    formData.append('employee_photo', selectedPhoto);
  }

  // Step 2: Personal
  [
    'employee_gender',
    'employee_fathers_name',
    'employee_mothers_name',
    'employee_marital_status',
    'employee_spouse_name',
    'employee_blood_group',
    'employee_religion',
  ].forEach((k) => appendIfPresent(k, data[k]));
  appendIfPresent('employee_date_of_birth', formatWizardDate(data.employee_date_of_birth));

  // Step 3: Contact + Emergency
  [
    'employee_personal_contact_no',
    'employee_alternative_contact_no',
    'employee_office_contact_no',
    'employee_personal_email',
    'employee_office_email',
    'employee_present_address',
    'employee_permanent_address',
  ].forEach((k) => appendIfPresent(k, data[k]));

  if (emergencyContacts.length > 0) {
    const validContacts = emergencyContacts.filter(
      (c) => c.employee_emergency_contact_name && c.employee_emergency_contact_no
    );
    if (validContacts.length > 0) {
      formData.append('emergency_contacts', JSON.stringify(validContacts));
      formData.append(
        'employee_emergency_contact_name',
        validContacts[0].employee_emergency_contact_name || ''
      );
      formData.append(
        'employee_emergency_contact_relationship',
        validContacts[0].employee_emergency_contact_relationship || ''
      );
      formData.append(
        'employee_emergency_contact_no',
        validContacts[0].employee_emergency_contact_no || ''
      );
      formData.append(
        'employee_emergency_contact_address',
        validContacts[0].employee_emergency_contact_address || ''
      );
    }
  }

  // Step 4: Education & Certificates
  appendIfPresent('employee_highest_achieved_degree', data.employee_highest_achieved_degree);
  appendIfPresent(
    'employee_highest_achieving_institution_name',
    data.employee_highest_achieving_institution_name
  );
  [
    'employee_psc_certificate',
    'employee_jsc_certificate',
    'employee_ssc_certificate',
    'employee_hsc_certificate',
    'employee_diploma_certificate',
    'employee_bachelor_certificate',
    'employee_master_certificate',
    'employee_phd_certificate',
  ].forEach((certKey) => {
    if (selectedFiles[certKey]) formData.append(certKey, selectedFiles[certKey]);
  });

  // Step 5: Work Experience
  if (data.employee_previous_organization_name) {
    formData.append(
      'employee_previous_organization_name',
      data.employee_previous_organization_name
    );
    appendIfPresent(
      'employee_previous_organization_designation',
      data.employee_previous_organization_designation
    );
    appendIfPresent(
      'employee_previous_organization_joining_date',
      formatWizardDate(data.employee_previous_organization_joining_date)
    );
    appendIfPresent(
      'employee_previous_organization_leaving_date',
      formatWizardDate(data.employee_previous_organization_leaving_date)
    );
  }
  if (selectedFiles.employee_previous_organization_experience_certificate) {
    formData.append(
      'employee_previous_organization_experience_certificate',
      selectedFiles.employee_previous_organization_experience_certificate
    );
  }

  // Step 6: Nationality & Identity Docs
  appendIfPresent('employee_nationality', data.employee_nationality);
  appendIfPresent('employee_national_id', data.employee_national_id);
  appendIfPresent('employee_passport_number', data.employee_passport_number);
  appendIfPresent('employe_ssn', data.employe_ssn);
  if (data.employee_birth_certificate_number) {
    formData.append(
      'employee_birth_certificate_number',
      String(data.employee_birth_certificate_number).trim()
    );
  }
  [
    'employee_national_id_scanned_copy',
    'employee_passport_scanned_copy',
    'employee_other_nationality_document',
  ].forEach((docKey) => {
    if (selectedFiles[docKey]) formData.append(docKey, selectedFiles[docKey]);
  });

  // Step 7: Bank Info
  [
    'bank_name',
    'branch_name',
    'account_number',
    'account_type',
    'account_holder_name',
    'bank_address',
  ].forEach((k) => appendIfPresent(k, data[k]));
  if (selectedFiles.bank_document) {
    formData.append('bank_document', selectedFiles.bank_document);
  }

  // Step 8: Medical History
  [
    'asthma_history',
    'diabetes_history',
    'heart_disease_history',
    'epilepsy_history',
    'kidney_disease_history',
    'blood_pressure_history',
  ].forEach((flagKey) => formData.append(flagKey, data[flagKey] ? 'true' : 'false'));
  appendIfPresent('allergy_history', data.allergy_history);

  // Step 9: Police Case
  formData.append('police_case_history', data.police_case_history ? 'true' : 'false');
  appendIfPresent('police_case_description', data.police_case_description);

  // Step 10: Salary Structure
  if (data.salary_structure) {
    formData.append('salary_structure', data.salary_structure);
    appendIfPresent(
      'effective_from',
      formatWizardDate(data.effective_from || data.salary_effective_from)
    );
    appendIfPresent(
      'effective_to',
      formatWizardDate(data.effective_to || data.salary_effective_to)
    );
    appendIfPresent('custom_base_salary', data.custom_base_salary);
    appendIfPresent('custom_hourly_rate', data.custom_hourly_rate);
    appendIfPresent('salary_remarks', data.salary_remarks);
    if (selectedFiles.salary_document) {
      formData.append('salary_document', selectedFiles.salary_document);
    }
  }

  // Step 11: Work Schedule
  if (data.employee_workshift) {
    formData.append('employee_workshift', data.employee_workshift);
    formData.append('workshift', data.employee_workshift);
    appendIfPresent('schedule_effective_from', formatWizardDate(data.schedule_effective_from));
    appendIfPresent('schedule_effective_to', formatWizardDate(data.schedule_effective_to));
    formData.append('schedule_is_current', data.schedule_is_current === true ? 'true' : 'false');
  }

  return formData;
};
