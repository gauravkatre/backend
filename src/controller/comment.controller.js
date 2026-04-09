import mongoose from "mongoose"
import {Comment} from "../models/comment.model.js"
import {ApiError} from "../utils/ApiError.js"
import {ApiResponse} from "../utils/ApiResponse.js"
import {asyncHandler} from "../utils/asyncHandler.js"
 

const getVideoComments = asyncHandler(async (req, res) => {
    const { videoId } = req.params;

    const comments = await Comment.find({ video: videoId })
        .populate("owner", "username avatar")
        .sort({ createdAt: 1 });

    res.status(200).json(new ApiResponse(200, comments, "Comments fetched successfully"));
})


const addComment = asyncHandler(async (req, res) => {
    const { videoId } = req.params;
    const { content } = req.body;
    if (!content || content.trim() === "") {
        throw new ApiError(400, "Comment content is required");
    }
    const comment = await Comment.create({
        content: content,
        video: videoId,
        owner: req.user._id,
    }); 
    if (!comment) {
        throw new ApiError(400, "Failed to add comment");
    }
    return res.status(201).json(new ApiResponse(201, comment, "Comment added successfully"));
})

const updateComment = asyncHandler(async (req, res) => {
    const { content } = req.body;
    if (!content || content.trim() === "") {
        throw new ApiError(400, "Comment content is required");
    }
    const comment = await Comment.findByIdAndUpdate(req.params.commentId,
        { content: content },
        { new: true }
    );
    if (!comment) {
        throw new ApiError(400, "Failed to update comment");
    }
    return res.status(200).json(new ApiResponse(200, comment, "Comment updated successfully"));
})

const deleteComment = asyncHandler(async (req, res) => {
    const comment = await Comment.findByIdAndDelete(req.params.commentId);
    if (!comment) {
        throw new ApiError(400, "Failed to delete comment");
    }
    return res.status(200).json(new ApiResponse(200, null, "Comment deleted successfully"));
})

export {
    getVideoComments, 
    addComment, 
    updateComment,
     deleteComment
    }
