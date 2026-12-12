import { Job, Queue, Worker } from "bullmq"
import { defaultQueueOptions, redisConnection } from "../config/queue.js"
import prisma from "../config/database.js"

export const commentQueueName = "commentQueue"

interface CommentJobDataType{
    id: number,
    comment: string
}

export const commentQueue = new Queue(commentQueueName, {
    connection: redisConnection,
    defaultJobOptions: {
        ...defaultQueueOptions,
        delay: 500
    }
})

export const commentWorker = new Worker(commentQueueName, async (job: Job) => {
    const data: CommentJobDataType = job.data

    await prisma.clashComments.create({
        data: {
            comment: data?.comment,
            clash_id: Number(data?.id)
        }
    })
}, {
    connection: redisConnection
})
