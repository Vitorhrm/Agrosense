import { useEffect, useState } from "react"
import { getSupabase } from "../../lib/supabase"

type Crop = { id: string; name: string; kc_mid: number; source_url: string }

export function CropReference({ current = "" }: { current?: string }) {
  const [crops, setCrops] = useState<Crop[] | null>(null)
  const [unavailable, setUnavailable] = useState(false)
  const [cropId, setCropId] = useState("")
  const crop = crops?.find(item => item.id === cropId)

  useEffect(() => {
    const controller = new AbortController()
    async function load() {
      try {
        const { data, error } = await getSupabase().from("agro_crop_catalog")
          .select("id,name,kc_mid,source_url")
          .order("name").abortSignal(controller.signal)
        if (error) throw error
        if (!controller.signal.aborted) setCrops(data)
      } catch {
        if (!controller.signal.aborted) setUnavailable(true)
      }
    }
    void load()
    return () => controller.abort()
  }, [])

  return <label>Cultura
    <select required={!current} disabled={!crops && !current} value={cropId} onChange={event => setCropId(event.target.value)}>
      <option value="">{current || (unavailable ? "Catálogo indisponível" : crops ? "Escolha uma cultura" : "Carregando catálogo…")}</option>
      {crops?.filter(item => item.name.toLocaleLowerCase("pt-BR") !== current.toLocaleLowerCase("pt-BR"))
        .map(item => <option key={item.id} value={item.id}>{item.name}</option>)}
    </select>
    <input type="hidden" name="crop" value={crop?.name ?? current} />
    {crop && <>
      <input type="hidden" name="kc" value={crop.kc_mid} />
      <input type="hidden" name="source" value={"FAO, Irrigation Water Needs, tabela 8 · " + crop.source_url} />
    </>}
  </label>
}
