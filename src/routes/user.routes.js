import { upload }   from "../middlewares/multer.middleware.js";
import { Router } from "express";
import { regesterUser } from "../controller/user.controller.js";
import { verifyJWT } from "../middlewares/auth.middleware.js";
import { loginUser,logoutUser,refreshAccessToken,changeCurrentPassword,getCurrentUser,updateUserAvatar,updateCurrentUser,getUserChannelProfile,getWatchHistory } from "../controller/user.controller.js";
const router = Router()

router.route("/register").post(
    upload.fields([
        {
            name: "avatar",
            maxCount: 1
        }, 
       
    ]),
    regesterUser
    )
router.route("/login").post(
    loginUser
    )
router.route("/logout").post(verifyJWT, logoutUser)
router.route("/refresh-token").post(refreshAccessToken)
router.route("/change-password").post(verifyJWT, changeCurrentPassword)
router.route("/current-user").get(verifyJWT, getCurrentUser)
router.route("/update-account").patch(verifyJWT, updateCurrentUser)

router.route("/avatar").patch(verifyJWT, upload.single("avatar"), updateUserAvatar)


router.route("/c/:username").get(verifyJWT, getUserChannelProfile)
router.route("/history").get(verifyJWT, getWatchHistory)


export default router