import { User } from "../models/user.models.js";
import { ApiResponse } from "../utils/api_response.js";
import { ApiError } from "../utils/api_error.js";
import { asyncHandler } from "../utils/async_handler.js";
import { emailVerficationMailgenContent, forgotPasswordMailgenContent, sendEmail } from "../utils/mail.js";
import jwt from "jsonwebtoken";

const generateAccessAndRefreshToken = async (userId) => {
    try {
        const user = User.findById(userId);
        const acessToken = user.generateAccessToken();
        const refreshToken = user.generateRefreshToken();

        user.refreshToken = refreshToken;
        await user.save({validateBeforeSave : false});

        return {acessToken , refreshToken};
    } catch (error) {
        throw new ApiError(
            500,
            "something went wrong while generating access token"
        );
    }
}

const registerUser = asyncHandler(
    async (req , res) => {
        const {email , username , password , role} = req.body;

        const existedUser = await User.findOne({
            $or : [{username},{email}]
        });

        if(existedUser){
            throw new ApiError(409, "user with email and username already exist");
        }

        const user = await User.create({
            email,
            password,
            username,
            isEmailVerified : false
        });

        const {unhashedToken , hashedToken , tokenExpiry} = user.generateTemporaryToken();

        user.emailVerificationToken = hashedToken;
        user.emailVerificationExpiry = tokenExpiry;

        user.save({validateBeforeSave : false});

        await sendEmail(
            {
                email : user?.email,
                subject : "Please verify your email",
                mailgenContent : emailVerficationMailgenContent(
                    user.username,
                    `${req.protocol}://${req.get("host")}/api/v1/users/verify-email/${unhashedToken}`,
                )
            }
        );

        const createdUser = await User.findById(user._id).select(
            "-password -refreshToken -emailVerificationToken -emailVerificationExpiry"
        );

        if(!createdUser){
            throw new ApiError(
                500,
                "something went wrong while registering the user"
            );
        }

        return res.status(201).json(
            new ApiResponse(
                200,
                {user : createdUser},
                "User registered successfully and verification email has been sent on your email"
            )
        );
    }
);

const login = asyncHandler(
    async (req , res) => {
        const {email , password , username} = req.body;

        if(!email){
            throw new ApiError(400,"email is required");
        }

        const user = await User.findOne({email});

        if(!user) {
            throw new ApiError(400 , "User does not exists");
        }

        const isPasswordValid = await user.isPasswordCorrect(password);

        if(!isPasswordValid){
            throw new ApiError(400, "Invalid Password");
        }

        const {accessToken , refreshToken} = await generateAccessAndRefreshToken(user._id);

        const loggedInUser = await User.findById(user._id).select(
            "-password -refreshToken -emailVerification -eemailVerificationExpiry"
        );

        const options = {
            httpOnly : true,
            secure : true
        }

        return res
            .status(200)
            .cookie("accessToken" , accessToken , options)
            .cookie("refreshToken" , refreshToken , options)
            .json(
                new ApiResponse(
                    200,
                    {
                        user : loggedInUser,
                        accessToken,
                        refreshToken
                    },
                    "User Logged in successfully"
                )
            );
    }
);

const logOut = asyncHandler(
    async(req , res) => {
        await User.findByIdAndUpdate(
            req.user._id,
            {
                $set : {
                    refreshToken : ""
                }
            },
            {
                new : true
            }
        );

        const options = {
            httpOnly : true,
            secure : true
        }

        return res
            .status(200)
            .clearCookie("accessToken" , options)
            .clearCookie("refreshToken" , options)
            .json(
                new ApiResponse(
                    200,
                    "User logged out successfully"
                )
            );
    }
);

const getCurrentUser = asyncHandler(
    async (req , res) => {
        return res
            .status(200)
            .json(
                new ApiResponse(
                    200,
                    req.user,
                    "Current User fetched successfully"
                )
            );
    }
);

const verifyEmail = asyncHandler(
    async(req , res) => {
        const {verificationToken} = req.params;

        if(!verificationToken){
            throw new ApiError(
                400,
                "Email verification token is missing"
            );
        }

        let hashedToken = crypto
            .createHash("sha256")
            .update(verificationToken)
            .digest("hex")
        
        const user = await User.findOne({
            emailVerificationToken : hashedToken,
            emailVerificationExpiry : {$gt : Date.now()}
        });

        if(!user){
            throw new ApiError(
                400,
                "email verification token is expiry or invalid"
            );
        }

        user.emailVerificationExpiry = undefined;
        user.emailVerificationToken = undefined;

        user.isEmailVerified = true

        await user.save({validateBeforeSave : false});

        return res
            .status(200)
            .json(
                new ApiResponse(
                    200,
                    {
                        isEmailVerified : true
                    },
                    "email is verified"
                )
            );
    }
);

const resendEmailVerification = asyncHandler(
    async(req,res) => {
        const user = await User.findById(req.user?._id);

        if(!user) {
            throw new ApiError(
                400,
                "User does not exist"
            );
        }

        if(user.isEmailVerified){
            throw new ApiError(
                400,
                "Email is already verified"
            );
        }

        const { unhashedToken , hashedTOken , tokenExpiry } = user.generateTemporaryToken();

        user.emailVerificationToken = hashedTOken;
        user.emailVerificationExpiry = tokenExpiry;

        await user.save({validateBeforeSave : false});

        await sendEmail(
            {
                email : user?.email,
                subject : "Please verify your email",
                mailgenContent : emailVerficationMailgenContent(
                    user.username,
                    `${req.protocol}://${req.get("host")}/api/v1/users/verify-email/${unhashedToken}`
                )
            }
        );

        return res
            .status(200)
            .json(
                new ApiResponse(
                    200,
                    {},
                    "Mail has been sent to your email id"
                )
            );
    }
);

const refreshAccessToken = asyncHandler(
    async(req , res) => {
        const incomingRefreshToken = req.cookies.refreshToken || req.body.refreshToken;

        if(!incomingRefreshToken){
            throw new ApiError(
                400,
                "Unauthorized access"
            );
        }
        try {
            const decodedToken = jwt.verify(
                incomingRefreshToken,
                process.env.REFRESH_TOKEN_SECRET
            );

            const user = await User.findById(decodedToken?._id);

            if(!user){
                throw new ApiError(
                    401,
                    "invalid refresh token"
                );
            }

            if(incomingRefreshToken!= user?.refreshToken){
                throw new ApiError(
                    401, 
                    "your refresh token is expired"
                );
            }

            const options = {
                httpOnly : true,
                secure : true
            }

            const { accessToken , refreshToken : newRefreshToken } = await generateAccessAndRefreshToken(user._id);

            user.refreshToken = newRefreshToken;
            user.save();

            return res
                .status(200)
                .cookie("accessToken" , accessToken , options)
                .cookie("refreshToken" , newRefreshToken , options)
                .json(
                    new ApiResponse(
                        200,
                        {accessToken , newRefreshToken},
                        "access token refreshed"
                    )
                );

        } catch (error) {
            throw new ApiError(
                401,
                "invalid refresh Token"
            );
        }
    }
);

const forgotPasswordRequest = asyncHandler(
    async(req , res) => {
        const {email} = req.body;

        const user = User.findOne({email});

        if(!user){
            throw new ApiError(
                404,
                "User does not exist"
            );
        }

        const {unhashedToken , hashedToken , tokenExpiry} = user.generateTemporaryToken();

        user.forgotPassowrdToken = hashedToken;
        user.forgotPassowrdExpiry = tokenExpiry;

        await user.save({validateBeforeSave : false});

        await sendEmail(
            {
                email : user?.email,
                subject : "Password reset request",
                mailgenContent : forgotPasswordMailgenContent(
                    user.username,
                    `${process.env.FORGOT_PASSWORD_REDIRECT_URL}/${unhashedToken}`
                )
            }
        );

        return res
            .status(200)
            .json(
                new ApiResponse(
                    200,
                    {},
                    "Password reset mail has been sent on your mail id"
                )
            );
    }
);

const resetForgotPassword = asyncHandler(
    async(req, res) => {
        const {resetToken} = req.params;
        const {newPassword} = req.body;

        let hashedToken = crypto
            .createHash("sha256")
            .update(resetToken)
            .digest("hex");
        
        const user = await User.findOne({
            forgotPasswordTOken : hashedToken,
            forgotPasswordExpiry : {$gt : Date.now()}
        })

        if(!user){
            throw new ApiError(
                489,
                "Token is invalid or expired"
            );
        }

        user.forgotPasswordExpiry = undefined;
        user.forgotPasswordTOken = undefined;

        user.password = newPassword;

        await user.save({validateBeforeSave : false});

        return res
            .status(200)
            .json(
                new ApiResponse(
                    200,
                    {},
                    "Password reset successfully"
                )
            );
    }
);

const changeCurrentPassword = asyncHandler(
    async(req , res) => {
        const {oldPassword , newPassword} = req.body;

        const user = await User.findById(req.user?._id);

        const isPasswordValid = await user.isPasswordCorrect(oldPassword);

        if(!isPasswordValid){
            throw new ApiError(
                400,
                "Invalid old password"
            );
        }

        user.password = newPassword;
        await user.save({validateBeforeSave : false});

        return res
            .status(200)
            .json(
                new ApiResponse(
                    200,
                    {},
                    "Password change successfully"
                )
            );
    }
);

export { 
    registerUser,
    login,
    logOut,
    getCurrentUser,
    verifyEmail,
    resendEmailVerification,
    refreshAccessToken,
    forgotPasswordRequest,
    resetForgotPassword,
    changeCurrentPassword
};
