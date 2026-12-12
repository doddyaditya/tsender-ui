import AirdropForm from "./AirdropForm"
import { useConnection } from "wagmi"

export default function HomeContent() {
    const { isConnected } = useConnection()
    return <div>{isConnected ? <AirdropForm /> : "Please connect your wallet to access..."}</div>
}
