import mongoose from "mongoose"
import { User } from "../models/user.model.js";
import path from "path";
import { uploadOnCloudinary } from "../utils/cloudinary.js"; 
import {asyncHandler} from "../utils/asyncHandler.js";
import { ApiError } from "../utils/ApiError.js";
import {  ApiResponse } from "../utils/ApiResponse.js";



const generateAccessTokenAndRefreshToken = async(userId) => {
    try{
        const user=await User.findById(userId);
        const accessToken=user.generateAccessToken();
        const refreshToken=user.generateRefreshToken();
        user.refreshToken=refreshToken;
        user.save();
        return {accessToken, refreshToken}}
    
    catch (error) {
        throw new ApiError(500,"Error in generating tokens");}
}

const regesterUser = asyncHandler(async (req, res) => {
     // get user details from frontend
    // validation - not empty
    // check if user already exists: username, email
    // check for images, check for avatar
    // upload them to cloudinary, avatar
    // create user object - create entry in db
    // remove password and refresh token field from response
    // check for user creation
    // return res
    const {email, username, fullName, password} = req.body;

    if([email,username,fullName,password].some((field) => field?.trim()==="")){
       throw new ApiError(400,"All fields are required");
    }
    const exitUser = await User.findOne({
        $or:[{email},{username}]
    })
    if(exitUser){
        throw new ApiError(409,"User with given email/username already exists");
    }
const avatar = req.files?.avatar?.[0]?.path;

if (!avatar) {
  throw new ApiError(400, "Avatar image is required");
}
console.log("FILES =", req.files);
const avatarPath = path.resolve(req.files.avatar[0].path);
console.log("Uploading to Cloudinary:", avatarPath);

const avatarUploadResponse = await uploadOnCloudinary(avatarPath);

if (!avatarUploadResponse) {
  throw new ApiError(
    400,
    "Could not upload avatar image, please try again later"
  );
}
    const user=await User.create({
        email,
        username:username.toLowerCase(),
        fullName,
        password,
        avatar:avatarUploadResponse.url,
        
    })
    const createdUser=await User.findById(user._id).select("-password -refreshToken")

    if (!createdUser) {
        throw new ApiError(500, "Something went wrong while registering the user")
    }

    return res.status(201).json(
        new  ApiResponse(200, createdUser, "User registered Successfully")
    )

})

const loginUser= asyncHandler(async (req,res) =>{
      // req body -> data
    // username or email
    //find the user
    //password check
    //access and referesh token
    //send cookie
    const { email,password,username }=req.body;



    if(!email && !username){
        throw new ApiError(400,"Email and Username are required");
    }

    const user = await User.findOne({
       $or:[{email},{username}]
    })


    if(!user){
        throw new ApiError(404,"User not found with given email/username");
    }


    const isPasswordValid = await user.isPasswordCorrect(password);


    if(!isPasswordValid){
        throw new ApiError(401,"Invalid password");
    }

    const {accessToken, refreshToken} = await generateAccessTokenAndRefreshToken(user._id);

    const loggedInUser = await User.findById(user._id).select("-password -refreshToken")

    const options = {
        httpOnly: true,
        secure: true
    }

    return res.status(200)
    .cookie("refreshToken", refreshToken, options)
    .cookie("accessToken", accessToken, options)
    .json(
        new ApiResponse(
            200, 
            {
                user: loggedInUser, accessToken, refreshToken
            },
            "User logged In Successfully"
        )
    )})

const logoutUser = asyncHandler(async (req, res) => {
    await User.findByIdAndUpdate(
        req.user._id,
        {
            $unset:{ refreshToken:1}
        },{
            new:true
        })

    const options = {
        httpOnly: true,
        secure: true
    }
    return res.status(200)
    .clearCookie("refreshToken", options)
    .clearCookie("accessToken", options)
    .json(
        new ApiResponse(200, null, "User logged out successfully")
    )


})

const refreshAccessToken = asyncHandler(async (req, res) => {
    const incommingToken=req.cookies?.refreshToken || req.body?.refreshToken;
    if (!incommingToken) {
        throw new ApiError(401,"Refresh token is required");
    }
    const decodedToken=jwt.verify(incommingToken, process.env.REFRESH_TOKEN_SECRET);
    const user=await User.findById(decodedToken?._id)
    if(!user){
        throw new ApiError(401,"Invalid refresh token - user not found");
    }
    if(incommingToken!==user.refreshToken){
        throw new ApiError(401,"Refresh token mismatch - possible token reuse detected");
    }
    const options = {
        httpOnly: true,
        secure: true
    }
    const {newAccessToken, newRefreshToken}=await generateAccessTokenAndRefreshToken(user._id);
    return res.status(200)
    .cookie("refreshToken", newRefreshToken, options)
    .cookie("accessToken", newAccessToken, options)
    .json(
        new ApiResponse(
            200,    
            {
                accessToken:newAccessToken,
                refreshToken:newRefreshToken},
            "Access token refreshed successfully"
        )
    )
})

const changeCurrentPassword = asyncHandler(async (req,res) =>{
    const { currentPassword, newPassword } = req.body;

    const user =await User.findById(req.user?._id);
    const isPasswordValid = await user.isPasswordCorrect(currentPassword);
    if(!isPasswordValid){
        throw new ApiError(401,"Current password is incorrect");
    }
    user.password=newPassword;
    await user.save({validateBeforeSave:true});
    return res.status(200).json(
        new ApiResponse(200,null,"Password changed successfully")
    )


})

const getCurrentUser = asyncHandler(async (req,res) =>{
    const user = await User.findById(req.user?._id).select("-password -refreshToken");
    return res.status(200).json(
        new ApiResponse(200,user,"User details fetched successfully")
    )});

const updateCurrentUser = asyncHandler(async (req,res) =>{
    const { fullName, username } = req.body;
    if (!fullName || !username) {
        throw new ApiError(400,"Full name and username are required");
    }
    const updatedUser = await User.findByIdAndUpdate(
        req.user?._id,
        
        { set:{fullName,
             username:username.toLowerCase() 
            }},
        { new: true }
    ).select("-password -refreshToken");

    return res.status(200).json(
        new ApiResponse(200,updatedUser,"User details updated successfully")
    )
});

const updateUserAvatar = asyncHandler(async(req, res) => {
    const avatarLocalPath = req.file?.path

    if (!avatarLocalPath) {
        throw new ApiError(400, "Avatar file is missing")
    }

    //TODO: delete old image - assignment

    const avatar = await uploadOnCloudinary(avatarLocalPath)

    if (!avatar.url) {
        throw new ApiError(400, "Error while uploading on avatar")
        
    }

    const user = await User.findByIdAndUpdate(
        req.user?._id,
        {
            $set:{
                avatar: avatar.url
            }
        },
        {new: true}
    ).select("-password")

    return res
    .status(200)
    .json(
        new ApiResponse(200, user, "Avatar image updated successfully")
    )
})

const getUserChannelProfile = asyncHandler(async(req,res) => {
    const {username}=req.params;
    if (!username?.trim()) {
        throw new ApiError(400,"Username is required");
    }
    const channel=await User.aggregate([{
        $match:{username:username.toLowerCase()}
    }
    ,{
        $lookup:{
            from:'subscriptions',
            localField:'_id',
            foreignField:'channel',
            as:'subscribers'
        }
    },
    {
        $lookup:{
            from:'subscriptions',
            localField:'_id',
            foreignField:'subscriber',
            as:'subscribedTo'
        }
    },
    {
        $addFields:{
            subscribersCount:{$size:'$subscribers'},
            subscribedToCount:{$size:'$subscribedTo'},
            isSubscribed:{
                $cond:{
                    if:{$in:[req.user?._id,'$subscribers.subscriber']},
                    then:true,
                    else:false
                }
            }
    }},
    { $project:{
            username:1,
            fullName:1,
            email:1,
            avatar:1,
            subscribersCount:1,
            subscribedToCount:1,
            isSubscribed:1
        }}
])
})

const getWatchHistory = asyncHandler(async(req, res) => {
    const user = await User.aggregate([
        {
            $match: {
                _id: new mongoose.Types.ObjectId(req.user._id)
            }
        },
        {
            $lookup: {
                from: "videos",
                localField: "watchHistory",
                foreignField: "_id",
                as: "watchHistory",
                pipeline: [
                    {
                        $lookup: {
                            from: "users",
                            localField: "owner",
                            foreignField: "_id",
                            as: "owner",
                            pipeline: [
                                {
                                    $project: {
                                        fullName: 1,
                                        username: 1,
                                        avatar: 1
                                    }
                                }
                            ]
                        }
                    },
                    {
                        $addFields:{
                            owner:{
                                $first: "$owner"
                            }
                        }
                    }
                ]
            }
        }
    ])

    return res
    .status(200)
    .json(
        new ApiResponse(
            200,
            user[0].watchHistory,
            "Watch history fetched successfully"
        )
    )
})

export {regesterUser,
        loginUser ,
        logoutUser,
        refreshAccessToken,
        changeCurrentPassword,
        getCurrentUser,
        updateCurrentUser,
        updateUserAvatar,
        getUserChannelProfile,
        getWatchHistory
}
