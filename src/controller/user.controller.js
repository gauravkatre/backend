import mongoose from "mongoose"
import { User } from "../models/user.model.js";
import path from "path";
import { uploadOnCloudinary } from "../utils/cloudinary.js"; 
import {asyncHandler} from "../utils/asyncHandler.js";
import { ApiError } from "../utils/ApiError.js";
import {  ApiResponse } from "../utils/ApiResponse.js";
import { JsonWebTokenError } from "jsonwebtoken";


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
export {regesterUser,
        loginUser ,
        logoutUser,
}
