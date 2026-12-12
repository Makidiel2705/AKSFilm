const { methodFeature } = require('../../utils/methodFeature');

describe('Unit Test: methodFeature Class', () => {
    let mockQueryObj;

    beforeEach(() => {
        mockQueryObj = {
            find: jest.fn().mockReturnThis(),
            sort: jest.fn().mockReturnThis(),
            select: jest.fn().mockReturnThis(),
            skip: jest.fn().mockReturnThis(),
            limit: jest.fn().mockReturnThis(),
        };
    });

    describe('filtering()', () => {
        test('phải loại bỏ các trường đặc biệt: page, sort, limit, fields', () => {
            const queryStr = {
                page: '2',
                sort: '-year',
                limit: '10',
                fields: 'title,year',
                genres: 'Drama'
            };

            const feature = new methodFeature(queryStr, mockQueryObj).filtering();

            expect(mockQueryObj.find).toHaveBeenCalledWith({ genres: 'Drama' });
            expect(feature).toBeInstanceOf(methodFeature);
        });

        test('phải chuyển đổi toán tử gte, gt, lte, lt thành dạng $gte, $gt, $lte, $lt của MongoDB', () => {
            const queryStr = {
                year: { gte: '1990', lte: '2020' },
                'imdb.rating': { gt: '8' }
            };

            new methodFeature(queryStr, mockQueryObj).filtering();

            expect(mockQueryObj.find).toHaveBeenCalledWith({
                year: { $gte: '1990', $lte: '2020' },
                'imdb.rating': { $gt: '8' }
            });
        });
    });

    describe('sorting()', () => {
        test('nên sort theo tham số truyền vào và thay dấu phẩy bằng khoảng trắng', () => {
            const queryStr = { sort: 'year,title' };

            new methodFeature(queryStr, mockQueryObj).sorting();

            expect(mockQueryObj.sort).toHaveBeenCalledWith('year title');
        });

        test('nên fallback sort theo -createdAt nếu không truyền sort', () => {
            const queryStr = {};

            new methodFeature(queryStr, mockQueryObj).sorting();

            expect(mockQueryObj.sort).toHaveBeenCalledWith('-createdAt');
        });
    });

    describe('fieldLimit()', () => {
        test('nên select đúng các trường và thay dấu phẩy bằng khoảng trắng', () => {
            const queryStr = { fields: 'title,year,poster' };

            new methodFeature(queryStr, mockQueryObj).fieldLimit();

            expect(mockQueryObj.select).toHaveBeenCalledWith('title year poster');
        });

        test('nên fallback loại bỏ trường -__v nếu không truyền fields', () => {
            const queryStr = {};

            new methodFeature(queryStr, mockQueryObj).fieldLimit();

            expect(mockQueryObj.select).toHaveBeenCalledWith('-__v');
        });
    });

    describe('pagination()', () => {
        test('nên tính đúng skip và limit cho page = 3, limit = 10', () => {
            const queryStr = { page: '3', limit: '10' };

            new methodFeature(queryStr, mockQueryObj).pagination();

            // skip = (3 - 1) * 10 = 20
            expect(mockQueryObj.skip).toHaveBeenCalledWith(20);
            expect(mockQueryObj.limit).toHaveBeenCalledWith(10);
        });

        test('nên fallback mặc định page = 1, limit = 100 nếu không truyền', () => {
            const queryStr = {};

            new methodFeature(queryStr, mockQueryObj).pagination();

            // skip = (1 - 1) * 100 = 0
            expect(mockQueryObj.skip).toHaveBeenCalledWith(0);
            expect(mockQueryObj.limit).toHaveBeenCalledWith(100);
        });
    });
});
