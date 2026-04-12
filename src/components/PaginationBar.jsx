import { Pagination, Form } from "react-bootstrap";

const PAGE_SIZE_OPTIONS = [10, 20, 50, 100];

const PaginationBar = ({ info, onPage, pageSize, onPageSizeChange, pageSizeOptions = PAGE_SIZE_OPTIONS }) => {
    const { currentPage, totalPage, previousPage, nextPage } = info;
    const pages = Array.from({ length: totalPage }, (_, i) => i + 1)
        .filter(p => p !== 1 && p !== totalPage && Math.abs(p - currentPage) <= 2);

    return (
        <div className="d-flex align-items-center justify-content-end flex-wrap gap-4">
            {onPageSizeChange && (
                <div className="d-flex align-items-center gap-2">
                    <span className="text-muted small">Rows per page:</span>
                    <Form.Select
                        size="sm"
                        style={{ width: "auto" }}
                        value={pageSize}
                        onChange={e => onPageSizeChange(Number(e.target.value))}
                    >
                        {pageSizeOptions.map(opt => (
                            <option key={opt} value={opt}>{opt}</option>
                        ))}
                    </Form.Select>
                </div>
            )}
            <Pagination className="d-flex justify-content-end mb-0" size="sm">
                <Pagination.Prev disabled={!previousPage} onClick={() => onPage(currentPage - 1)} />

                <Pagination.Item active={currentPage === 1} onClick={() => onPage(1)}>1</Pagination.Item>
                {currentPage > 4 && <Pagination.Ellipsis disabled />}
                {pages.map(p => (
                    <Pagination.Item key={p} active={currentPage === p} onClick={() => onPage(p)}>{p}</Pagination.Item>
                ))}
                {currentPage + 2 < totalPage - 1 && <Pagination.Ellipsis disabled />}
                {totalPage > 1 && (
                    <Pagination.Item active={currentPage === totalPage} onClick={() => onPage(totalPage)}>{totalPage}</Pagination.Item>
                )}

                <Pagination.Next disabled={!nextPage} onClick={() => onPage(currentPage + 1)} />
            </Pagination>
        </div>
    );
};

export default PaginationBar;
