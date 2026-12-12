import type { Server } from "socket.io"
import { votingQueue, votingQueueName } from "./jobs/VotingJob.js"
import { commentQueue, commentQueueName } from "./jobs/CommentJob.js"

export function setupSocket(io: Server){
    io.on("connection", (socket) => {
        // Events are namespaced per clash: "clashing-<id>" for votes, "clashing_comment-<id>" for comments
        socket.onAny(async (eventName: string, data: any) => {
            try{
                if(eventName.startsWith("clashing-")){
                    await votingQueue.add(votingQueueName, data)
                    socket.broadcast.emit(`clashing-${data?.clashId}`, data)
                }

                else if(eventName.startsWith("clashing_comment-")){
                    await commentQueue.add(commentQueueName, data)
                    socket.broadcast.emit(`clashing_comment-${data?.id}`, data)
                }
            }

            catch(error){
                console.log("Socket event error", error)
            }
        })
    })
}
