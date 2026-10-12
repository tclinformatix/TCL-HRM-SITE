import { describe, it, expect, vi, beforeEach } from 'vitest';
import { fetchCurrentProfile } from '@/hooks/useCurrentEmployee';
import { http } from '@/utils/httpClient';

vi.mock('@/utils/httpClient', () => ({
  http: {
    get: vi.fn(),
  },
}));

const mockProfileResponse = {
  user_id: '26884ec1-a49c-4251-a023-fb4976615e54',
  is_superuser: false,
  is_employee: true,
  employee_id: 'TCL99999',
  full_name: 'TCL Informatix Ltd Admin',
  picture: 'http://localhost:8000/media_files/employee_photos/TCL99999/Screenshot_5.png',
  employee_status: 'Active',
  working_location: {
    id: 1,
    name: 'Head Office',
  },
  department: {
    id: 156,
    name: 'test 4',
  },
  designation: {
    id: 460,
    title: 'test-1',
  },
  gender: 'male',
  date_of_birth: '1996-07-02',
  blood_group: 'A+',
  company: {
    id: 1,
    company_uuid: '9dbef4fc-f248-4a40-bfe6-a1454436b893',
    name: 'Tanvir Constructions Limited',
    short_name: 'TCL',
    logo: 'http://localhost:8000/media_files/company/logos/Tanvir%20Constructions%20Limited/tcl1080x1080.png',
  },
  contact_information: {
    personal_contact_no: '01674595838',
    alternative_contact_no: '01674595838',
    office_contact_no: '01674595838',
    personal_email: 'tcl@gmail.com',
    office_email: '',
    present_address: 'Regnum',
    permanent_address: 'Regnum',
  },
};

describe('useCurrentEmployee Service & Helper', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('fetchCurrentProfile calls http.get with the my-profile endpoint', async () => {
    http.get.mockResolvedValueOnce(mockProfileResponse);
    const result = await fetchCurrentProfile();
    expect(http.get).toHaveBeenCalledWith(
      '/api/system_manager/common-properties/my-profile/'
    );
    expect(result).toEqual(mockProfileResponse);
  });

  it('correctly maps company id to string and extracts core fields', async () => {
    http.get.mockResolvedValueOnce(mockProfileResponse);
    const profile = await fetchCurrentProfile();

    const companyId = profile?.company?.id ? String(profile.company.id) : '';
    expect(companyId).toBe('1');
    expect(profile.company.name).toBe('Tanvir Constructions Limited');
    expect(profile.employee_id).toBe('TCL99999');
    expect(profile.full_name).toBe('TCL Informatix Ltd Admin');
    expect(profile.department.id).toBe(156);
    expect(profile.designation.title).toBe('test-1');
  });

  it('gracefully handles empty company in profile response', async () => {
    http.get.mockResolvedValueOnce({
      ...mockProfileResponse,
      company: null,
    });
    const profile = await fetchCurrentProfile();
    const companyId = profile?.company?.id ? String(profile.company.id) : '';
    expect(companyId).toBe('');
  });
});
