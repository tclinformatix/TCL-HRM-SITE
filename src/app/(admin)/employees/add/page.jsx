import FileUpload from '@/components/FileUpload';
import PageTitle from '@/components/PageTitle';
import EmployeeAddCard from './components/EmployeeAddCard';
import AddEmployee from './components/AddEmployee';
import { Col, Row } from 'react-bootstrap';

export const metadata = {
  title: 'Add Employee'
};

const EmployeeAddPage = () => {
  return (
    <>
      <PageTitle title="Add Employee" subName="Employee Management" />
      <Row>
        <EmployeeAddCard />
        <Col xl={9} lg={12}>
          <FileUpload title="Add Employee Photo" />
          <AddEmployee />
        </Col>
      </Row>
    </>
  );
};

export default EmployeeAddPage;