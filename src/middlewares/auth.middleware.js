import { User } from "../models/user.models.js";
import { ApiError } from "../utils/api_error.js";
import { asyncHandler } from "../utils/async_handler.js";
import jwt from "jsonwebtoken";

export const verifyJWT = asyncHandler(
    async(req , res, next) => {
        const token = req.cookies?.accessToken || req.header("Authorization")?.replace("Bearer ", "");

        if(!token){
            throw new ApiError(
                401,
                "Unauthorized request"
            );
        }

        try{
            const decodedToken = jwt.verify(token , process.env.ACCESS_TOKEN_SECRET);
            const user = await User.findById(decodedToken?._id).select("-password -emailVerificationToken -emailVerificationExpiry -refreshToken"); 

            if(!user) {
                throw new ApiError(
                    401, 
                    "invalid access Token"
                );
            }

            req.user = user;
            next();
        } catch(err){
            throw new ApiError(
                401,
                "invalid Access Token"
            );
        }
    }
);