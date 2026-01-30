import mongoose, { isValidObjectId } from "mongoose"
import {Tweet} from "../models/tweet.model.js"
import {User} from "../models/user.model.js"
import {ApiError} from "../utils/ApiError.js"
import {ApiResponse} from "../utils/ApiResponse.js"
import {asyncHandler} from "../utils/asyncHandler.js"

const createTweet = asyncHandler(async (req, res) => {
    //TODO: create tweet
    const {content}=req.body;
    if(!content||content.trim()===""){
        throw new ApiError(400,"Tweet content is required");
    }
    const tweet = await Tweet.create({
        content:content,
        owner:req.user._id,
    });

    if(!tweet){
        throw new ApiError(400,"Failed to create tweet");
    }

    return res.status(201).json(new ApiResponse(201,tweet,"Tweet created successfully"));
})

const getUserTweets = asyncHandler(async (req, res) => {
    const {userId} = req.params;
    console.log("userId:", userId);
    console.log("valid:", isValidObjectId(userId));

    if(!isValidObjectId(userId)){
        throw new ApiError(400,"Invalid user id");
    }
    const tweets = await Tweet.find({ owner: userId })

    return res.status(200).json(new ApiResponse(200,tweets,"User tweets fetched successfully"));
})

const updateTweet = asyncHandler(async (req, res) => {
    const {content}=req.body;
    if(!content||content.trim()===""){
        throw new ApiError(400,"Tweet content is required");
    }
    const tweet = await Tweet.findByIdAndUpdate(req.params.tweetId,
        {content:content},
        {new:true}
    );
    if(!tweet){
        throw new ApiError(400,"Failed to update tweet");
    }
    return res.status(200).json(new ApiResponse(200,tweet,"Tweet updated successfully"));
})

const deleteTweet = asyncHandler(async (req, res) => {
    const tweet = await Tweet.findByIdAndDelete(req.params.tweetId);
    if(!tweet){
        throw new ApiError(400,"Failed to delete tweet");
    }
    return res.status(200).json(new ApiResponse(200,null,"Tweet deleted successfully"));
})

export {
    createTweet,
    getUserTweets,
    updateTweet,
    deleteTweet
}