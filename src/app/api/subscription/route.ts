import prisma from "@/lib/prisma";
import { auth } from "@clerk/nextjs/server";
import { NextResponse } from "next/server";


export async function POST(req:Request){
  const {userId}=await auth();

  if(!userId){
    return new Response("User unauthorized",{status:401});
  }
  try {
    const user=await prisma.user.findUnique({
      where:{id:userId}
    })
    if(!userId){
      return NextResponse.json({error:"User unauthorized"},{status:401});
    }
    const subscriptionEnds=new Date();
    subscriptionEnds.setMonth(subscriptionEnds.getUTCMonth()+1);
    const updatedUser=await prisma.user.update({
      where:{id:userId},
      data:{
        isSubscribed:true,
        subcriptionEnds:subscriptionEnds
      }
    })
    return NextResponse.json({
      message:"Subscription Ended Successfully",
      subscriptionEnds:updatedUser.subcriptionEnds
    },{status:201})

  } catch (error) {
    console.error("Error Updating User",error)
      return NextResponse.json({
      error:"Internal Server error",
    },{status:500})
  }

}


export async function GET(req:Request){
  const {userId}=await auth();

  if(!userId){
    return new Response("User unauthorized",{status:401});
  }
  try {
    const user=await prisma.user.findUnique({
      where:{id:userId},
      select:{
        isSubscribed:true,
        subcriptionEnds:true
      }
    })
    if(!userId){
      return NextResponse.json({error:"User unauthorized"},{status:401});
    }

    const now=new Date();
    if(user?.subcriptionEnds && user.subcriptionEnds<now){
      await prisma.user.update({
        where:{id:userId},
        data:{
          isSubscribed:false,
          subcriptionEnds:null
        }
      })
    }
    return NextResponse.json({
      isSubscribed:user?.isSubscribed,
      subscriptionEnds:user?.subcriptionEnds
    })
  } catch (error) {
    console.error("Error Updating User",error)
      return NextResponse.json({
      error:"Internal Server error",
    },{status:500})
  }
}