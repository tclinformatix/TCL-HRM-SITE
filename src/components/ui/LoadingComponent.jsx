import PageTitle from "@/components/ui/PageTitle";
import { Card, CardBody, Col, Row, Spinner } from 'react-bootstrap';


const LoadingComponent = ({
    pageTitle,
    pageSubName,
    message = "Loading..."
}) => (
    <>
        {/* <PageTitle subName={pageSubName} title={pageTitle} /> */}
        <Row>
            <Col xl={12}>
                <Card>
                    <CardBody className="text-center py-5">
                        <Spinner animation="border" variant="primary" />
                        <p className="mt-2">{message}</p>
                    </CardBody>
                </Card>
            </Col>
        </Row>
    </>
)

export default LoadingComponent;
