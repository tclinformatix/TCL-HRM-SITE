import { Pagination } from "react-bootstrap";

const PaginationBar = ({ info, onPage }) => {
    const { currentPage, totalPage, previousPage, nextPage } = info;
    const pages = Array.from({ length: totalPage }, (_, i) => i + 1)
        .filter(p => p !== 1 && p !== totalPage && Math.abs(p - currentPage) <= 2);

    return (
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
    );
};

export default PaginationBar;