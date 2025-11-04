import { headers } from "next/headers";
import { Webhook } from "svix";
import { WebhookEvent } from "@clerk/nextjs/server";
import prisma from "@/lib/prisma";
import { error } from "console";
import { json } from "stream/consumers";

export async function POST(req:Request){
  const WEBHOOK_SECRET=process.env.WEBHOOK_SECRET;

  if(!WEBHOOK_SECRET){
    throw new Error("Please enter WEbhook Secret");
  }

const headerPayload = await headers();
console.log("All headers:", Object.fromEntries(headerPayload.entries()));
const svix_id = headerPayload.get("svix-id");
const svix_timestamp = headerPayload.get("svix-timestamp");
const svix_signature = headerPayload.get("svix-signature");
  console.log("Svix id is:",svix_id)
  if(!svix_id || !svix_signature || !svix_timestamp){
    return new Response("Error occured no svix-headers",{status:400})
  }

  const payload=await req.json();
  const body=JSON.stringify(payload);
  
  const wh = new Webhook(WEBHOOK_SECRET);

  let evt:WebhookEvent;
  try {
    evt=wh.verify(body,{
      "svix-id": svix_id,
      "svix-timestamp": svix_timestamp,
      "svix-signature": svix_signature,
    }) as WebhookEvent
  } catch (error) {
    console.error("Error verifying Webhook")
    return new Response("Error Occured",{status:400});
  }

  const id=evt.data;
  const eventType=evt.type

  if(eventType==="user.created"){
    try {
      const {email_addresses,primary_email_address_id}=evt.data;
      console.log("Email address is:",email_addresses);
      const primaryEmail=email_addresses.find(
        (email)=>email.id===primary_email_address_id
      )
      if(!primaryEmail){
        return new Response("No Primary Email Found",{status:400});
      }
      //Now create a user in postgres
      const newUser=await prisma.user.create({
        data:{
          id:evt.data.id!,
          email:primaryEmail.email_address,
          isSubscribed:false
        }
      })
      console.log("New user created",newUser);



    } catch (error) {
      return new Response("Error Creating user in Database",{status:400});
      }
  }

  return new Response("Webhook Recieved Successfully",{status:200});
}