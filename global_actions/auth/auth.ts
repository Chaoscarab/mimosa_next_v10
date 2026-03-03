"use server"
import { SignupFormSchema } from "./zod";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import logger from "../winston/config_winston";
import { prisma as db } from "@/prisma";
import { saltAndHash } from "./saltAndHash";

export const logout = async () => {
    redirect("/api/auth/signout");
  };


  //used for registering a new user
  const getUserByEmail = async (email: string) => {
    try {
      const user = await db.user.findUnique({
        where: {
          email,
        },
      });
      return user;
    } catch (error) {
      logger.error("Error checking for existing user email", error);
      throw new Error("Error checking for existing user email");
    }
  };

 const getReferralCode = async (referralCode: string) => {
    try {
      console.log(referralCode)
      const referral = await db.referral.findUnique({
        where: {
          code: referralCode,
        },
      });
      console.log(referral)

      return referral;
    } catch (error) {
      console.log(error)
      logger.error("Error verifying user referral code", error);
      throw new Error("Error verifying user referral code");
    }
  }

export const registerWithCreds = async (formData: FormData) => {
  logger.info("Registering user with credentials")
  //validate the form data using zod
  const validatedFields = SignupFormSchema.safeParse({
    firstName: formData.get('firstName'),
    lastName: formData.get('lastName'),
    email: formData.get('email'),
    emailConfirmation: formData.get('emailConfirmation'),
    password: formData.get('password'),
    passwordConfirmation: formData.get('passwordConfirmation'),
    referralCode: formData.get('referralCode')
  });
  
  //return the errors if the validation fails
  if (!validatedFields.success) {
    return {
      errors: validatedFields.error.flatten().fieldErrors,
      message: 'Invalid form submission'
    };
  }
  //destructure the validated fields
  const {firstName, lastName, email, emailConfirmation, password, passwordConfirmation, referralCode  } = validatedFields.data

  try{
    //check if the client has a valid referral code
   const validCode = await getReferralCode(referralCode)
    //if the referral code is not valid, return an error
   if(!validCode){
    return {
      errors: {
        referralCode: ['Invalid referral code']
      },
      message: 'Invalid form submission'
    };
   }else{
    //check if the user already exists
    const existingUser = await getUserByEmail(email);
    //if the user already exists, return an error
    if (existingUser) {
      return {
        errors: {
          email: ['Email already exists']
        },
        message: 'Invalid form submission'
      };
    } else {

      if(password !== passwordConfirmation){
        return {
          errors: {
            passwordConfirmation: ['Password and password confirmation do not match']
          },
          message: 'Invalid form submission'
        };
      }
      if(email !== emailConfirmation){
        return {
          errors: {
            emailConfirmation: ['Email and email confirmation do not match']
          },
          message: 'Invalid form submission'
        };
      }
      //hash the password
      const hashedPassword = await saltAndHash(password);
      //create the user
      await db.user.create({
        data: {
          first_name: firstName,
          last_name: lastName,
          email: email,
          hashed_password: hashedPassword,
        }
      });
      return {
        errors: null,
        message: 'success'
      };
    }
   }
   
  }catch(e){
    logger.error("Error creating user", e);
    return {
      errors: {
        server: ['Error creating user']
      },
      message: 'Error creating user'
    };
  }
}