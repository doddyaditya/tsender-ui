import InputField from "./ui/InputField"
import { useState, useMemo, useEffect } from "react"
import { readContract, waitForTransactionReceipt } from "@wagmi/core"
import { useChainId, useConfig, useConnection, useWriteContract, useReadContracts } from "wagmi"
import { chainsToTSender, erc20Abi, tsenderAbi } from "@/app/utils/constants"
import { calculateTotal } from "@/app/utils"

export default function AirdropForm() {
    const [tokenAddress, setTokenAddress] = useState("")
    const [recipients, setRecipients] = useState("")
    const [amounts, setAmounts] = useState("")
    const chainId = useChainId()
    const config = useConfig()
    const connection = useConnection()
    const total: number = useMemo(() => calculateTotal(amounts), [amounts])
    const { data: hash, isPending, isSuccess, mutateAsync } = useWriteContract()
    const tokenDetails = useReadContracts({
        contracts: [
            { address: tokenAddress as `0x${string}`, abi: erc20Abi, functionName: "name" },
        ],
    })

    useEffect(() => {
        const savedToken = localStorage.getItem("tokenAddress")
        const savedRecipients = localStorage.getItem("recipients")
        const savedAmounts = localStorage.getItem("amounts")

        if (savedToken) setTokenAddress(savedToken)
        if (savedRecipients) setRecipients(savedRecipients)
        if (savedAmounts) setAmounts(savedAmounts)
    }, [])

    useEffect(() => {
        localStorage.setItem("tokenAddress", tokenAddress)
        localStorage.setItem("recipients", recipients)
        localStorage.setItem("amounts", amounts)
    }, [tokenAddress, recipients, amounts])

    async function handleSubmit() {
        const tSenderAddress = chainsToTSender[chainId]["tsender"]
        const approvedAmount = await getApprovedAmount(tSenderAddress)
        if (approvedAmount < total) {
            const approvalHash = await mutateAsync({
                abi: erc20Abi,
                address: tokenAddress as `0x${string}`,
                functionName: "approve",
                args: [tSenderAddress as `0x${string}`, BigInt(total)],
            })
            console.log("Approval hash", approvalHash)

            const approvalReceipt = await waitForTransactionReceipt(config, {
                hash: approvalHash,
            })

            console.log("Approval confirmed", approvalReceipt)

            await mutateAsync({
                abi: tsenderAbi,
                address: tSenderAddress as `0x${string}`,
                functionName: "airdropERC20",
                args: [
                    tokenAddress as `0x${string}`,
                    recipients
                        .split(/[\n,]+/)
                        .map(address => address.trim())
                        .filter(recipient => recipient !== ""),
                    amounts
                        .split(/[\n,]+/)
                        .map(amount => amount.trim())
                        .filter(amount => amount !== "")
                        .map(amount => parseFloat(amount)),
                    BigInt(total),
                ],
            })
        } else {
            await mutateAsync({
                abi: tsenderAbi,
                address: tSenderAddress as `0x${string}`,
                functionName: "airdropERC20",
                args: [
                    tokenAddress as `0x${string}`,
                    recipients
                        .split(/[\n,]+/)
                        .map(address => address.trim())
                        .filter(recipient => recipient !== ""),
                    amounts
                        .split(/[\n,]+/)
                        .map(amount => amount.trim())
                        .filter(amount => amount !== "")
                        .map(amount => parseFloat(amount)),
                    BigInt(total),
                ],
            })
        }
        localStorage.removeItem("tokenAddress")
        localStorage.removeItem("recipients")
        localStorage.removeItem("amounts")
    }

    async function getApprovedAmount(tSenderAddress: string | null): Promise<number> {
        if (!tSenderAddress) {
            alert("No address found, please use a supported chain")
            return 0
        }
        const amount = await readContract(config, {
            address: tokenAddress as `0x${string}`,
            abi: erc20Abi,
            functionName: "allowance",
            args: [connection.address, tSenderAddress as `0x${string}`],
        })
        return amount as number
    }

    return (
        <div className="max-w-md justify-center">
            <InputField
                label="Token Address"
                placeholder="0x"
                value={tokenAddress}
                onChange={value => setTokenAddress(value)}
            />
            <InputField
                label="Recipients (comma or new line separated)"
                placeholder="0x123..., 0x456..."
                value={recipients}
                large={true}
                onChange={value => setRecipients(value)}
            />
            <InputField
                label="Amounts (wei; comma or new line separated)"
                placeholder="100, 200, 300"
                value={amounts}
                large={true}
                onChange={value => setAmounts(value)}
            />
            <div
                className={`bg-white mb-4 py-1 px-3 border border-zinc-300 placeholder:text-zinc-500 text-zinc-900 shadow-xs rounded-lg focus:ring-[4px] focus:ring-zinc-400/15 focus:outline-none h-24 align-text-top`}
            >
                <label className="text-sm font-bold text-gray-700">Transaction Details</label>
                <div className="flex justify-between">
                    <p className="text-sm font-light text-gray-700">Token Name:</p>
                    <p className="text-sm font-light text-gray-700">
                        {tokenDetails.data?.[0]?.result as string}
                    </p>
                </div>
                <div className="flex justify-between">
                    <p className="text-sm font-light text-gray-700">Amount (wei):</p>
                    <p className="text-sm font-bold text-gray-700">
                        {total > 0 ? total.toString() : "0"}
                    </p>
                </div>
                <div className="flex justify-between">
                    <p className="text-sm font-light text-gray-700">Amount (tokens):</p>
                    <p className="text-sm font-bold text-gray-700">
                        {total * 1e-18 >= 1e-2 ? (total * 1e-18).toString() : "0.00"}
                    </p>
                </div>
            </div>

            <button
                onClick={handleSubmit}
                className={
                    isPending
                        ? "animate-spin"
                        : "" +
                          `inline-full items-center gap-2 py-4 rounded-lg bg-indigo-600 text-medium font-semibold text-white shadow-sm shadow-indigo-600/20 transition-all duration-200 ease-in-out hover:bg-indigo-500 hover:shadow-md hover:shadow-indigo-600/30 active:bg-indigo-700 active:scale-[0.98] focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50 disabled:hover:bg-indigo-600`
                }
                disabled={isPending}
            >
                {isPending ? "Sending Tokens..." : "Send Tokens"}
            </button>
        </div>
    )
}
