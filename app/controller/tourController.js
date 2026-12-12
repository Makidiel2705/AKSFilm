const { user } = require('./../model/userModal')
const { methodFeature } = require('./../utils/methodFeature')
const { catchAsync } = require('./../utils/catchAsync')

exports.getTour = catchAsync( async (req, res, next) => {
        const TourMethod = new methodFeature(req.query, user.find()) //(queryStr, queryObj)
            .filtering() // return TourMethod
            .sorting() // => TourMethod.sorting()
            .fieldLimit()
            .pagination()
        // tương đương TourMethod.filtering(); TourMethod.sorting();...
        // EXECUTE QUERY
        const tourResult = await TourMethod.queryObj.exec(); // thực thi query
        console.log(tourResult);

        // SEND RESPONSE
        res.status(200).json({
            status: "success",
            results: tourResult.length,
            data: { 
                tourResult
            }
        });
    });

// exports.getTour = async (req, res) => { // getTour là middleware, return promise (async)
//     try {
//         // URL: /api/v1/tours?difficulty=easy&duration=5&price[lte]=1000&sort=-ratingsAverage
//         // &page=2&limit=3&fields=name,price,ratingsAverage
//         // console.log("URL Param", req.query); // { difficulty: 'easy', duration: '5', price: { lte: '1000' }, sort: 'ratingsAverage', page: '2', limit: '3', fields: 'name,price,ratingsAverage' }

//         const TourMethod = new methodFeature(req.query, user.find()) //(queryStr, queryObj)
//             .filtering() // return TourMethod
//             .sorting() // => TourMethod.sorting()
//             .fieldLimit()
//             .pagination()
//         // tương đương TourMethod.filtering(); TourMethod.sorting();...
//         // EXECUTE QUERY
//         const tourResult = await TourMethod.queryObj.exec(); // thực thi query
//         console.log(tourResult);

//         // SEND RESPONSE
//         res.status(200).json({
//             status: "success",
//             results: tourResult.length,
//             data: {
//                 tourResult
//             }
//         });
//     } catch (error) {
//         res.status(404).json({
//             status: "fail",
//             message: error.message
//         });
//     }
// }

exports.getTourbyID = async (req, res) => {
    try {
        const userID = req.params.id;
        const foundUser = await user.findById(userID); // return user by id
        res
            .status(200)
            .json({
                "user_ID_get": userID,
                "status": "success",
                "data": {
                    foundUser
                }
            })
    }
    catch (error) {
        res
            .status(500)
            .json({
                "error": error
            })
    }
}

exports.updateTourbyID = async (req, res) => {
    try {
        const userID = req.params.id;
        const updateData = req.body;
        const options = {
            new: true, // return new user after update
            runValidators: true // apply check validators before update
        }
        const updatedUser = await user.findByIdAndUpdate(userID, updateData, options);
        console.log("new user: ", updatedUser);
        res
            .status(200)
            .json({
                "user_id_update": userID,
                "status": "success",
                "result": updatedUser
            })

    }
    catch (error) {
        res
            .status(500)
            .json({
                "error": error
            })
        console.log(error);
    }
}

exports.deleteTourbyID = async (req, res) => {
    try {
        const userID = req.params.id;
        const foundUser = await user.findById(userID);
        const deleteResult = await foundUser.deleteOne();
        res
            .status(200)
            .json({
                "user_id_delete": userID,
                "status": "success",
                "result": deleteResult
            })
    }
    catch (error) {
        res
            .status(500)
            .json({
                "error": error
            })
        console.log(error);
    }
}

// exports.checkTourValid = (req, res, next) => {
//     if (!Object.hasOwn(req.body, 'id')) {
//         return res
//         .status(400)
//         .end("BAD REQUEST")
//     }
//         next();
// }

exports.createTour = async (req, res) => {
    try {
        // console.log(typeof(req.body), " va ",req.body);
        const newUser = await user.create(req.body); //req.body is object
        res
            .status(200)
            .json({
                'result': "success",
                data: newUser
            })
    }
    catch (error) {
        res
            .status(500)
            .json({
                "error": error
            })
        console.log(error);
    }
}

exports.getTourStat = async (req, res) => {
    try {
        const stats = await user.aggregate([
            // 1. $match: Chỉ lọc ra các User có email đuôi hợp lệ (bỏ qua email rỗng)
            {
                $match: {
                    email: { $regex: /@/ }
                }
            },
            // 2. $project: Thêm trường 'domain' bằng cách cắt chuỗi email ở đằng sau dấu '@'
            // Và ẩn trường password đi
            {
                $project: {
                    name: 1,
                    email: 1,
                    // Cắt email theo dấu '@' và lấy phần tử thứ 2 (chính là domain)
                    domain: { $arrayElemAt: [{ $split: ['$email', '@'] }, 1] }
                }
            },
            // 3. $group: Gom nhóm các User theo 'domain' và tính toán
            {
                $group: {
                    _id: '$domain',                // Gom nhóm theo domain (vd: gameofthron.es, gmail.com)
                    numUsers: { $sum: 1 },         // Đếm số lượng user trong nhóm
                    userNames: { $push: '$name' }  // Gom danh sách các tên user vào 1 mảng
                }
            },
            // 4. $sort: Sắp xếp nhóm nào đông User nhất lên đầu
            {
                $sort: { numUsers: -1 } // -1 là giảm dần
            }
        ]);
        res.status(200).json({
            status: 'success',
            data: { stats }
        });
    } catch (error) {
        res.status(500).json({ status: 'fail', message: error.message });
    }
}