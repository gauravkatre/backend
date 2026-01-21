import { upload }   from "../middlewares/multer.middleware.js";
import { Router } from "express";
import { regesterUser } from "../controller/user.controller.js";
import { verifyJWT } from "../middlewares/auth.middleware.js";
import { loginUser,logoutUser } from "../controller/user.controller.js";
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

export default router