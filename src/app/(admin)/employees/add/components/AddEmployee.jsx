'use client';

import ChoicesFormInput from '@/components/from/ChoicesFormInput';
import TextAreaFormInput from '@/components/from/TextAreaFormInput';
import TextFormInput from '@/components/from/TextFormInput';
import IconifyIcon from '@/components/wrappers/IconifyIcon';
import { createEmployee, createEmployeePersonalInfo, createEmployeeContactInfo, createEmployeeEducationalInfo, createEmployeeWorkExperience, createEmployeeNationalityInfo, createEmployeeMedicalHistory, createEmployeePoliceCaseInfo, createEmployeeBankInfo } from '@/helpers/employeeData';
import { yupResolver } from '@hookform/resolvers/yup';
import { Button, Card, CardBody, CardHeader, CardTitle, Col, Row, Nav, Tab, Alert } from 'react-bootstrap';
import { useForm } from 'react-hook-form';
import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import * as yup from 'yup';

const AddEmployee = () => {
  const router = useRouter();
  const [activeTab, setActiveTab] = useState('basic');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  // Add these states after existing useState declarations:
  const [tabErrors, setTabErrors] = useState({});
  const [completedTabs, setCompletedTabs] = useState({});

  // Add this validation function:
  const validateTabCompletion = (formData) => {
    const errors = {};
    const completed = {};

    // Basic Info validation
    const basicRequired = ['employee_id', 'employee_first_name', 'employee_last_name', 'employee_status'];
    const basicErrors = basicRequired.filter(field => !formData[field]);
    if (basicErrors.length > 0) {
      errors.basic = `Missing: ${basicErrors.join(', ')}`;
      completed.basic = false;
    } else {
      completed.basic = true;
    }

    // Personal Info validation
    const personalRequired = ['employee_gender', 'employee_fathers_name', 'employee_mothers_name', 'employee_marital_status', 'employee_blood_group', 'employee_date_of_birth'];
    const personalErrors = personalRequired.filter(field => !formData[field]);
    if (personalErrors.length > 0) {
      errors.personal = `Missing: ${personalErrors.join(', ')}`;
      completed.personal = false;
    } else {
      completed.personal = true;
    }

    // Contact Info validation
    const contactRequired = ['employee_personal_contact_no', 'employee_personal_email', 'employee_present_address', 'employee_permanent_address'];
    const contactErrors = contactRequired.filter(field => !formData[field]);
    if (contactErrors.length > 0) {
      errors.contact = `Missing: ${contactErrors.join(', ')}`;
      completed.contact = false;
    } else {
      completed.contact = true;
    }

    // Education Info validation
    const educationRequired = ['employee_highest_achieved_degree', 'employee_highest_achieving_institution_name'];
    const educationErrors = educationRequired.filter(field => !formData[field]);
    if (educationErrors.length > 0) {
      errors.education = `Missing: ${educationErrors.join(', ')}`;
      completed.education = false;
    } else {
      completed.education = true;
    }

    // Nationality Info validation
    const nationalityRequired = ['employee_nationality'];
    const nationalityErrors = nationalityRequired.filter(field => !formData[field]);
    if (nationalityErrors.length > 0) {
      errors.nationality = `Missing: ${nationalityErrors.join(', ')}`;
      completed.nationality = false;
    } else {
      completed.nationality = true;
    }

    // Bank Info validation
    const bankRequired = ['bank_name', 'branch_name', 'account_number', 'account_type'];
    const bankErrors = bankRequired.filter(field => !formData[field]);
    if (bankErrors.length > 0) {
      errors.bank = `Missing: ${bankErrors.join(', ')}`;
      completed.bank = false;
    } else {
      completed.bank = true;
    }

    setTabErrors(errors);
    setCompletedTabs(completed);
    return { errors, completed };
  };

  // Comprehensive validation schema
  const employeeSchema = yup.object({
    // Basic Information
    employee_id: yup.string().required('Employee ID is required'),
    employee_first_name: yup.string().required('First name is required'),
    employee_middle_name: yup.string(),
    employee_last_name: yup.string().required('Last name is required'),
    employee_company: yup.string(),
    employee_department: yup.string(),
    employee_designation: yup.string(),
    employee_status: yup.string().required('Employee status is required'),
    employee_hiring_date: yup.date(),
    employee_joining_date: yup.date(),

    // Personal Information
    employee_gender: yup.string().required('Gender is required'),
    employee_fathers_name: yup.string().required('Father\'s name is required'),
    employee_mothers_name: yup.string().required('Mother\'s name is required'),
    employee_marital_status: yup.string().required('Marital status is required'),
    employee_spouse_name: yup.string(),
    employee_blood_group: yup.string().required('Blood group is required'),
    employee_date_of_birth: yup.date().required('Date of birth is required'),

    // Contact Information
    employee_personal_contact_no: yup.string().required('Personal contact is required'),
    employee_alternative_contact_no: yup.string(),
    employee_office_contact_no: yup.string(),
    employee_personal_email: yup.string().email('Invalid email').required('Personal email is required'),
    employee_office_email: yup.string().email('Invalid email'),
    employee_present_address: yup.string().required('Present address is required'),
    employee_permanent_address: yup.string().required('Permanent address is required'),

    // Educational Information
    employee_highest_achieved_degree: yup.string().required('Highest degree is required'),
    employee_highest_achieving_institution_name: yup.string().required('Institution name is required'),

    // Nationality Information
    employee_nationality: yup.string().required('Nationality is required'),
    employee_national_id: yup.string(),
    employee_passport_number: yup.string(),
    employe_ssn: yup.string(),

    // Bank Information
    bank_name: yup.string().required('Bank name is required'),
    branch_name: yup.string().required('Branch name is required'),
    account_number: yup.string().required('Account number is required'),
    account_type: yup.string().required('Account type is required'),
    account_holder_name: yup.string(),
  });

  const {
    handleSubmit,
    control,
    formState: { errors },
    watch,
    setValue,
    trigger
  } = useForm({
    resolver: yupResolver(employeeSchema),
    defaultValues: {
      employee_status: 'Active',
      employee_gender: 'male',
      employee_marital_status: 'Single',
      employee_blood_group: 'A+',
      employee_highest_achieved_degree: 'Bachelor',
      employee_nationality: 'Bangladeshi',
      account_type: 'Salary'
    }
  });

  // Add this useEffect to validate on form changes:
  const watchedFields = watch();
  useEffect(() => {
    validateTabCompletion(watchedFields);
  }, [watchedFields]);

  const onSubmit = async (data) => {
    try {
      setLoading(true);
      setError('');
      setSuccess('');

      // Format dates properly for API
      const formatDate = (dateString) => {
        if (!dateString) return null;
        const date = new Date(dateString);
        return date.toISOString().split('T')[0]; // Returns YYYY-MM-DD format
      };

      // Step 1: Create basic employee information
      const basicData = {
        employee_id: data.employee_id,
        employee_first_name: data.employee_first_name,
        employee_middle_name: data.employee_middle_name || '',
        employee_last_name: data.employee_last_name,
        employee_company: data.employee_company,
        employee_department: data.employee_department,
        employee_designation: data.employee_designation,
        employee_status: data.employee_status,
        employee_hiring_date: formatDate(data.employee_hiring_date),
        employee_joining_date: formatDate(data.employee_joining_date),
      };

      const createdEmployee = await createEmployee(basicData);
      const employeeId = createdEmployee.employee_id;

      // Step 2: Create personal information
      const personalData = {
        employee_id: employeeId,
        employee_gender: data.employee_gender,
        employee_fathers_name: data.employee_fathers_name,
        employee_mothers_name: data.employee_mothers_name,
        employee_marital_status: data.employee_marital_status,
        employee_spouse_name: data.employee_spouse_name || '',
        employee_blood_group: data.employee_blood_group,
        employee_date_of_birth: formatDate(data.employee_date_of_birth),
      };

      await createEmployeePersonalInfo(personalData);

      // Step 3: Create contact information
      const contactData = {
        employee_id: employeeId,
        employee_personal_contact_no: data.employee_personal_contact_no,
        employee_alternative_contact_no: data.employee_alternative_contact_no || '',
        employee_office_contact_no: data.employee_office_contact_no || '',
        employee_personal_email: data.employee_personal_email,
        employee_office_email: data.employee_office_email || '',
        employee_present_address: data.employee_present_address,
        employee_permanent_address: data.employee_permanent_address,
      };

      await createEmployeeContactInfo(contactData);

      // Step 4: Create educational information
      const educationalData = {
        employee_id: employeeId,
        employee_highest_achieved_degree: data.employee_highest_achieved_degree,
        employee_highest_achieving_institution_name: data.employee_highest_achieving_institution_name,
      };

      await createEmployeeEducationalInfo(educationalData);

      // Step 5: Create nationality information
      const nationalityData = {
        employee_id: employeeId,
        employee_nationality: data.employee_nationality,
        employee_national_id: data.employee_national_id || '',
        employee_passport_number: data.employee_passport_number || '',
        employe_ssn: data.employe_ssn || '',
      };

      await createEmployeeNationalityInfo(nationalityData);

      // Step 6: Create bank information
      const bankData = {
        employee_id: employeeId,
        bank_name: data.bank_name,
        branch_name: data.branch_name,
        account_number: data.account_number,
        account_type: data.account_type,
        account_holder_name: data.account_holder_name || data.employee_first_name + ' ' + data.employee_last_name,
      };

      await createEmployeeBankInfo(bankData);

      // Step 7: Create medical history (basic defaults)
      const medicalData = {
        employee_id: employeeId,
        asthma_history: false,
        diabetes_history: false,
        heart_disease_history: false,
        epilepsy_history: false,
        kidney_disease_history: false,
        blood_pressure_history: false,
        allergy_history: data.allergy_history || '',
      };

      await createEmployeeMedicalHistory(medicalData);

      // Step 8: Create police case information (basic defaults)
      const policeCaseData = {
        employee_id: employeeId,
        police_case_history: false,
        police_case_description: '',
      };

      await createEmployeePoliceCaseInfo(policeCaseData);

      setSuccess('Employee created successfully!');
      setTimeout(() => {
        router.push(`/employees/${employeeId}`);
      }, 2000);

    } catch (error) {
      console.error('Error creating employee:', error);
      setError(error.message || 'Failed to create employee. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const renderBasicInformation = () => (
    <Row>
      <Col lg={6}>
        <div className="mb-3">
          <TextFormInput
            control={control}
            name="employee_id"
            placeholder="EMP001"
            label="Employee ID *"
            error={errors.employee_id?.message}
          />
        </div>
      </Col>
      <Col lg={6}>
        <div className="mb-3">
          <label htmlFor="employee_status" className="form-label">Employment Status *</label>
          <ChoicesFormInput
            control={control}
            name="employee_status"
            className="form-control"
            id="employee_status"
          >
            <option value="Active">Active</option>
            <option value="Inactive">Inactive</option>
            <option value="On Leave">On Leave</option>
            <option value="Resigned">Resigned</option>
            <option value="Terminated">Terminated</option>
            <option value="Retired">Retired</option>
          </ChoicesFormInput>
        </div>
      </Col>
      <Col lg={4}>
        <div className="mb-3">
          <TextFormInput
            control={control}
            name="employee_first_name"
            placeholder="John"
            label="First Name *"
            error={errors.employee_first_name?.message}
          />
        </div>
      </Col>
      <Col lg={4}>
        <div className="mb-3">
          <TextFormInput
            control={control}
            name="employee_middle_name"
            placeholder="Michael"
            label="Middle Name"
          />
        </div>
      </Col>
      <Col lg={4}>
        <div className="mb-3">
          <TextFormInput
            control={control}
            name="employee_last_name"
            placeholder="Smith"
            label="Last Name *"
            error={errors.employee_last_name?.message}
          />
        </div>
      </Col>
      <Col lg={6}>
        <div className="mb-3">
          <TextFormInput
            control={control}
            name="employee_hiring_date"
            type="date"
            label="Hiring Date"
          />
        </div>
      </Col>
      <Col lg={6}>
        <div className="mb-3">
          <TextFormInput
            control={control}
            name="employee_joining_date"
            type="date"
            label="Joining Date"
          />
        </div>
      </Col>
    </Row>
  );

  const renderPersonalInformation = () => (
    <Row>
      <Col lg={6}>
        <div className="mb-3">
          <label htmlFor="employee_gender" className="form-label">Gender *</label>
          <ChoicesFormInput
            control={control}
            name="employee_gender"
            className="form-control"
            id="employee_gender"
          >
            <option value="male">Male</option>
            <option value="female">Female</option>
            <option value="other">Other</option>
            <option value="prefer_not_to_say">Prefer Not to Say</option>
          </ChoicesFormInput>
        </div>
      </Col>
      <Col lg={6}>
        <div className="mb-3">
          <TextFormInput
            control={control}
            name="employee_date_of_birth"
            type="date"
            label="Date of Birth *"
            error={errors.employee_date_of_birth?.message}
          />
        </div>
      </Col>
      <Col lg={6}>
        <div className="mb-3">
          <TextFormInput
            control={control}
            name="employee_fathers_name"
            placeholder="Father's Name"
            label="Father's Name *"
            error={errors.employee_fathers_name?.message}
          />
        </div>
      </Col>
      <Col lg={6}>
        <div className="mb-3">
          <TextFormInput
            control={control}
            name="employee_mothers_name"
            placeholder="Mother's Name"
            label="Mother's Name *"
            error={errors.employee_mothers_name?.message}
          />
        </div>
      </Col>
      <Col lg={6}>
        <div className="mb-3">
          <label htmlFor="employee_marital_status" className="form-label">Marital Status *</label>
          <ChoicesFormInput
            control={control}
            name="employee_marital_status"
            className="form-control"
            id="employee_marital_status"
          >
            <option value="Single">Single</option>
            <option value="Married">Married</option>
            <option value="Divorced">Divorced</option>
            <option value="Widowed">Widowed</option>
            <option value="Widower">Widower</option>
          </ChoicesFormInput>
        </div>
      </Col>
      <Col lg={6}>
        <div className="mb-3">
          <TextFormInput
            control={control}
            name="employee_spouse_name"
            placeholder="Spouse Name"
            label="Spouse Name (if married)"
          />
        </div>
      </Col>
      <Col lg={6}>
        <div className="mb-3">
          <label htmlFor="employee_blood_group" className="form-label">Blood Group *</label>
          <ChoicesFormInput
            control={control}
            name="employee_blood_group"
            className="form-control"
            id="employee_blood_group"
          >
            <option value="A+">A+</option>
            <option value="A-">A-</option>
            <option value="B+">B+</option>
            <option value="B-">B-</option>
            <option value="AB+">AB+</option>
            <option value="AB-">AB-</option>
            <option value="O+">O+</option>
            <option value="O-">O-</option>
          </ChoicesFormInput>
        </div>
      </Col>
    </Row>
  );

  const renderContactInformation = () => (
    <Row>
      <Col lg={6}>
        <div className="mb-3">
          <TextFormInput
            control={control}
            name="employee_personal_contact_no"
            placeholder="+1234567890"
            label="Personal Contact *"
            error={errors.employee_personal_contact_no?.message}
          />
        </div>
      </Col>
      <Col lg={6}>
        <div className="mb-3">
          <TextFormInput
            control={control}
            name="employee_alternative_contact_no"
            placeholder="+1234567890"
            label="Alternative Contact"
          />
        </div>
      </Col>
      <Col lg={6}>
        <div className="mb-3">
          <TextFormInput
            control={control}
            name="employee_personal_email"
            type="email"
            placeholder="john@example.com"
            label="Personal Email *"
            error={errors.employee_personal_email?.message}
          />
        </div>
      </Col>
      <Col lg={6}>
        <div className="mb-3">
          <TextFormInput
            control={control}
            name="employee_office_email"
            type="email"
            placeholder="john@company.com"
            label="Office Email"
            error={errors.employee_office_email?.message}
          />
        </div>
      </Col>
      <Col lg={12}>
        <div className="mb-3">
          <TextAreaFormInput
            control={control}
            name="employee_present_address"
            label="Present Address *"
            rows={3}
            placeholder="Enter present address"
            error={errors.employee_present_address?.message}
          />
        </div>
      </Col>
      <Col lg={12}>
        <div className="mb-3">
          <TextAreaFormInput
            control={control}
            name="employee_permanent_address"
            label="Permanent Address *"
            rows={3}
            placeholder="Enter permanent address"
            error={errors.employee_permanent_address?.message}
          />
        </div>
      </Col>
    </Row>
  );

  const renderEducationalInformation = () => (
    <Row>
      <Col lg={6}>
        <div className="mb-3">
          <label htmlFor="employee_highest_achieved_degree" className="form-label">Highest Degree *</label>
          <ChoicesFormInput
            control={control}
            name="employee_highest_achieved_degree"
            className="form-control"
            id="employee_highest_achieved_degree"
          >
            <option value="SSC">SSC</option>
            <option value="HSC">HSC</option>
            <option value="Diploma">Diploma</option>
            <option value="Bachelor">Bachelor</option>
            <option value="Master">Master</option>
            <option value="PhD">PhD</option>
          </ChoicesFormInput>
        </div>
      </Col>
      <Col lg={12}>
        <div className="mb-3">
          <TextFormInput
            control={control}
            name="employee_highest_achieving_institution_name"
            placeholder="University/Institution Name"
            label="Institution Name *"
            error={errors.employee_highest_achieving_institution_name?.message}
          />
        </div>
      </Col>
    </Row>
  );

  const renderNationalityInformation = () => (
    <Row>
      <Col lg={6}>
        <div className="mb-3">
          <label htmlFor="employee_nationality" className="form-label">Nationality *</label>
          <ChoicesFormInput
            control={control}
            name="employee_nationality"
            className="form-control"
            id="employee_nationality"
          >
            <option value="Bangladeshi">Bangladeshi</option>
            <option value="Indian">Indian</option>
            <option value="Emirati">Emirati</option>
            <option value="Nepali">Nepali</option>
            <option value="Bhutanese">Bhutanese</option>
            <option value="Sri Lankan">Sri Lankan</option>
            <option value="Pakistani">Pakistani</option>
            <option value="Afghani">Afghani</option>
            <option value="Other">Other</option>
          </ChoicesFormInput>
        </div>
      </Col>
      <Col lg={6}>
        <div className="mb-3">
          <TextFormInput
            control={control}
            name="employee_national_id"
            placeholder="National ID Number"
            label="National ID Number"
          />
        </div>
      </Col>
      <Col lg={6}>
        <div className="mb-3">
          <TextFormInput
            control={control}
            name="employee_passport_number"
            placeholder="Passport Number"
            label="Passport Number"
          />
        </div>
      </Col>
      <Col lg={6}>
        <div className="mb-3">
          <TextFormInput
            control={control}
            name="employe_ssn"
            placeholder="Social Security Number"
            label="SSN"
          />
        </div>
      </Col>
    </Row>
  );

  const renderBankInformation = () => (
    <Row>
      <Col lg={6}>
        <div className="mb-3">
          <TextFormInput
            control={control}
            name="bank_name"
            placeholder="Bank Name"
            label="Bank Name *"
            error={errors.bank_name?.message}
          />
        </div>
      </Col>
      <Col lg={6}>
        <div className="mb-3">
          <TextFormInput
            control={control}
            name="branch_name"
            placeholder="Branch Name"
            label="Branch Name *"
            error={errors.branch_name?.message}
          />
        </div>
      </Col>
      <Col lg={6}>
        <div className="mb-3">
          <TextFormInput
            control={control}
            name="account_number"
            placeholder="Account Number"
            label="Account Number *"
            error={errors.account_number?.message}
          />
        </div>
      </Col>
      <Col lg={6}>
        <div className="mb-3">
          <label htmlFor="account_type" className="form-label">Account Type *</label>
          <ChoicesFormInput
            control={control}
            name="account_type"
            className="form-control"
            id="account_type"
          >
            <option value="Savings">Savings</option>
            <option value="Salary">Salary</option>
            <option value="Current">Current</option>
            <option value="Joint">Joint</option>
            <option value="Business">Business</option>
            <option value="Corporate">Corporate</option>
          </ChoicesFormInput>
        </div>
      </Col>
      <Col lg={12}>
        <div className="mb-3">
          <TextFormInput
            control={control}
            name="account_holder_name"
            placeholder="Account Holder Name"
            label="Account Holder Name"
          />
        </div>
      </Col>
    </Row>
  );

  const tabs = [
    { key: 'basic', label: 'Basic Info', icon: 'solar:user-broken', content: renderBasicInformation },
    { key: 'personal', label: 'Personal', icon: 'solar:heart-broken', content: renderPersonalInformation },
    { key: 'contact', label: 'Contact', icon: 'solar:phone-broken', content: renderContactInformation },
    { key: 'education', label: 'Education', icon: 'solar:book-broken', content: renderEducationalInformation },
    { key: 'nationality', label: 'Nationality', icon: 'solar:flag-broken', content: renderNationalityInformation },
    { key: 'bank', label: 'Bank Info', icon: 'solar:card-broken', content: renderBankInformation }
  ];

  return (
    <form onSubmit={handleSubmit(onSubmit)}>
      {error && (
        <Alert variant="danger" className="mb-3">
          <IconifyIcon icon="solar:danger-circle-broken" className="me-2" />
          {error}
        </Alert>
      )}

      {success && (
        <Alert variant="success" className="mb-3">
          <IconifyIcon icon="solar:check-circle-broken" className="me-2" />
          {success}
        </Alert>
      )}

      <Card>
        <CardHeader>
          <CardTitle as={'h4'}>Employee Information</CardTitle>
        </CardHeader>
        <CardBody>
          <Tab.Container activeKey={activeTab} onSelect={setActiveTab}>
            <Nav variant="pills" className="flex-row mb-4">
              {tabs.map(tab => (
                <Nav.Item key={tab.key}>
                  <Nav.Link
                    eventKey={tab.key}
                    className={`d-flex align-items-center gap-2 me-2 mb-2 ${tabErrors[tab.key] ? 'border border-danger' :
                      completedTabs[tab.key] ? 'border border-success' : ''
                      }`}
                  >
                    <IconifyIcon icon={tab.icon} />
                    {tab.label}
                    {tabErrors[tab.key] && (
                      <IconifyIcon icon="solar:danger-circle-broken" className="text-danger ms-1" />
                    )}
                    {completedTabs[tab.key] && !tabErrors[tab.key] && (
                      <IconifyIcon icon="solar:check-circle-broken" className="text-success ms-1" />
                    )}
                  </Nav.Link>
                </Nav.Item>
              ))}
            </Nav>

            <Tab.Content>
              {tabs.map(tab => (
                <Tab.Pane key={tab.key} eventKey={tab.key}>
                  {tab.content()}
                </Tab.Pane>
              ))}
            </Tab.Content>

            {/* Tab Error Messages */}
            {Object.keys(tabErrors).length > 0 && (
              <Alert variant="warning" className="mt-3">
                <IconifyIcon icon="solar:info-circle-broken" className="me-2" />
                <strong>Incomplete Information:</strong>
                <ul className="mb-0 mt-2">
                  {Object.entries(tabErrors).map(([tabKey, errorMessage]) => (
                    <li key={tabKey}>
                      <strong>{tabs.find(t => t.key === tabKey)?.label}:</strong> {errorMessage}
                    </li>
                  ))}
                </ul>
              </Alert>
            )}
          </Tab.Container>
        </CardBody>
      </Card>

      <div className="mb-3 rounded">
        <Row className="justify-content-end g-2">
          <Col lg={2}>
            <Button
              variant="outline-primary"
              type="submit"
              className="w-100"
              disabled={loading}
            >
              {loading ? (
                <>
                  <div className="spinner-border spinner-border-sm me-2" role="status" />
                  Creating...
                </>
              ) : (
                <>
                  <IconifyIcon icon="solar:user-plus-broken" className="me-1" />
                  Create Employee
                </>
              )}
            </Button>
          </Col>
          <Col lg={2}>
            <Button
              variant="danger"
              className="w-100"
              type="button"
              onClick={() => router.push('/employees')}
              disabled={loading}
            >
              <IconifyIcon icon="solar:close-circle-broken" className="me-1" />
              Cancel
            </Button>
          </Col>
        </Row>
      </div>
    </form>
  );
};

export default AddEmployee;